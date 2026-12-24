import sys, os
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import os
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import bcrypt
import requests
from dotenv import load_dotenv

from fastapi import (
    FastAPI,
    HTTPException,
    Depends,
    UploadFile,
    File,
)

from fastapi.middleware.cors import CORSMiddleware

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials,
)

from jose import jwt, JWTError
from pydantic import BaseModel
from pypdf import PdfReader
from docx import Document
from sqlalchemy import text

from database import engine, SessionLocal
from models import Base, User, Job, Application, SavedJob


# ============================================================
# CONFIG
# ============================================================

load_dotenv(override=True)

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

if not JWT_SECRET_KEY:
    raise RuntimeError(
        "JWT_SECRET_KEY is missing from .env"
    )

JWT_ALGORITHM = "HS256"

TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"

OLLAMA_MODEL = "qwen2.5:3b"

# Used only for job-match skill checking (more accurate,
# slower) — CV analysis still uses the faster model above.
OLLAMA_SKILL_MATCH_MODEL = "gemma3:4b"

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = "qwen/qwen3.8-27b"

class MockAIResponse:
    def __init__(self, text):
        self.status_code = 200
        self._text = text
    def json(self):
        return {"response": self._text}

def post_to_ai(url, json, timeout=120):
    if GROQ_API_KEY:
        prompt = json.get("prompt", "")
        temp = json.get("options", {}).get("temperature", 0.3)
        try:
            r = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": GROQ_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": temp,
                },
                timeout=30,
            )
            if r.status_code == 200:
                data = r.json()
                content = data["choices"][0]["message"]["content"].strip()
                if content:
                    return MockAIResponse(content)
        except Exception as e:
            print(f"Groq API Error: {e}")
    return requests.post(url, json=json, timeout=timeout)

import tempfile
if os.getenv("VERCEL"):
    UPLOAD_DIR = Path(tempfile.gettempdir()) / "uploads"
else:
    UPLOAD_DIR = Path("uploads")

try:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
except Exception:
    UPLOAD_DIR = Path(tempfile.gettempdir()) / "uploads"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# ============================================================
# DATABASE
# ============================================================

Base.metadata.create_all(bind=engine)


# ============================================================
# APP
# ============================================================

app = FastAPI(
    title="CareerAI Backend",
    version="1.0.0",
    description="Pakistan-focused AI Career and Job Matching Backend",
)

@app.middleware("http")
async def fix_api_prefix(request, call_next):
    if request.scope.get("path", "").startswith("/api"):
        request.scope["path"] = request.scope["path"][4:] or "/"
    return await call_next(request)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app|https://.*\.ngrok-free\..*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


security = HTTPBearer()


# ============================================================
# REQUEST MODELS
# ============================================================

class SignupRequest(BaseModel):
    email: str
    password: str
    full_name: str
    phone: str | None = None
    city: str | None = None
    education: str | None = None
    salary_target: int | None = None


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    city: str | None = None
    education: str | None = None
    salary_target: int | None = None
    skills: str | None = None
    experience: str | None = None
    experience_years: int | None = None


class ApplyJobRequest(BaseModel):
    cover_letter: str | None = None


class JobCreateRequest(BaseModel):
    title: str
    company: str
    city: str | None = None
    description: str | None = None
    required_skills: str | None = None
    education_required: str | None = None
    min_experience_years: int | None = None
    salary_min: int | None = None
    salary_max: int | None = None
    job_type: str | None = None


class ChatRequest(BaseModel):
    message: str


# ============================================================
# LOGIN RATE LIMITING
#
# Simple in-memory tracking of failed login attempts per email.
# After MAX_LOGIN_ATTEMPTS failures, the account is temporarily
# locked for LOGIN_LOCKOUT_MINUTES. This resets if the backend
# restarts (acceptable for now — a real production setup would
# use a shared store like Redis).
# ============================================================

LOGIN_ATTEMPTS = {}

MAX_LOGIN_ATTEMPTS = 5
LOGIN_LOCKOUT_MINUTES = 15


def record_failed_login(email):

    now = datetime.now(timezone.utc)

    info = LOGIN_ATTEMPTS.get(
        email,
        {"count": 0, "locked_until": None},
    )

    info["count"] += 1

    if info["count"] >= MAX_LOGIN_ATTEMPTS:

        info["locked_until"] = now + timedelta(
            minutes=LOGIN_LOCKOUT_MINUTES
        )

        info["count"] = 0

    LOGIN_ATTEMPTS[email] = info


# ============================================================
# FREE PLAN LIMITS
# ============================================================

FREE_APPLICATION_LIMIT = 5
FREE_SAVED_JOBS_LIMIT = 10
FREE_CV_ANALYSIS_LIMIT = 1
FREE_CHAT_DAILY_LIMIT = 5


# ============================================================
# JWT
# ============================================================

def create_access_token(user_id: int, email: str):

    expire = (
        datetime.now(timezone.utc)
        + timedelta(minutes=TOKEN_EXPIRE_MINUTES)
    )

    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": expire,
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):

    token = credentials.credentials

    try:

        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
        )

        user_id = payload.get("sub")

        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token",
            )

        return int(user_id)

    except (JWTError, ValueError):

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token",
        )


# ============================================================
# CV EXTRACTION
# ============================================================

def extract_pdf_text(file_path: Path):

    reader = PdfReader(str(file_path))

    text_content = []

    for page in reader.pages:

        page_text = page.extract_text()

        if page_text:
            text_content.append(page_text)

    return "\n".join(text_content).strip()


def extract_docx_text(file_path: Path):

    document = Document(str(file_path))

    paragraphs = []

    for paragraph in document.paragraphs:

        if paragraph.text.strip():

            paragraphs.append(
                paragraph.text.strip()
            )

    return "\n".join(paragraphs).strip()


# ============================================================
# OLLAMA AI
# ============================================================

def analyze_with_ollama(cv_text: str):

    prompt = f"""
You are CareerAI, an AI career advisor focused on Pakistan.

Analyze the CV below.

Return ONLY valid JSON.

The JSON must contain exactly these fields:

{{
    "cv_score": 75,
    "candidate_summary": "short professional summary",
    "skills": ["skill 1", "skill 2"],
    "experience_summary": "summary of experience",
    "education": ["education item"],
    "strengths": ["strength"],
    "weaknesses": ["weakness"],
    "recommended_job_roles": ["role 1", "role 2", "role 3"],
    "recommended_industries": ["industry 1", "industry 2"],
    "skill_gaps": ["gap 1", "gap 2"],
    "career_advice": ["advice 1", "advice 2", "advice 3"]
}}

"cv_score" is a number from 0 to 100 rating how strong and
complete this CV is (clarity, relevant skills listed,
quantified achievements, structure). Base it only on what is
actually in the CV below.

Do not invent qualifications, skills, education or experience.

CV:
----------------
{cv_text}
----------------
"""

    try:

        response = post_to_ai(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.2,
                },
            },
            timeout=180,
        )

    except requests.exceptions.ConnectionError:

        raise HTTPException(
            status_code=503,
            detail="Ollama is not running. Start Ollama first.",
        )

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="Ollama took too long to respond.",
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Ollama connection error: {str(e)}",
        )

    if response.status_code != 200:

        raise HTTPException(
            status_code=500,
            detail=f"Ollama returned HTTP {response.status_code}",
        )

    try:

        result = response.json()

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Invalid response from Ollama.",
        )

    ai_response = result.get(
        "response",
        "",
    ).strip()

    if not ai_response:

        raise HTTPException(
            status_code=500,
            detail="Ollama returned an empty response.",
        )

    # Remove markdown JSON fences
    ai_response = (
        ai_response
        .replace("```json", "")
        .replace("```", "")
        .strip()
    )

    try:

        return json.loads(ai_response)

    except json.JSONDecodeError:

        start = ai_response.find("{")
        end = ai_response.rfind("}")

        if start != -1 and end != -1:

            try:

                return json.loads(
                    ai_response[start:end + 1]
                )

            except Exception:
                pass

        raise HTTPException(
            status_code=500,
            detail="Ollama returned invalid JSON.",
        )


# ============================================================
# AI SKILL MATCHING (semantic, industry-agnostic)
# ============================================================

def analyze_skill_match_with_ollama(
    required_skills,
    candidate_text,
):

    if not required_skills:

        return {
            "matched_skills": [],
            "missing_skills": [],
        }

    skills_list = ", ".join(required_skills)

    prompt = f"""
You are CareerAI, matching a candidate to a job.

Required skills for this job:
{skills_list}

Candidate's profile and CV:
----------------
{candidate_text[:6000]}
----------------

For EACH required skill, decide if the candidate has it or a
close equivalent, even if worded differently or from a
different industry (for example "React" counts for "ReactJS",
"Frontend Development" may count for "React", "Nursing" may
count for "Patient Care", "Bookkeeping" may count for
"Accounting").

Return ONLY valid JSON in exactly this format:

{{
    "matched_skills": ["skill from the required list", "..."],
    "missing_skills": ["skill from the required list", "..."]
}}

Rules:
- Every item in matched_skills and missing_skills MUST be
  copied EXACTLY, word-for-word, from the required skills list
  above.
- Every required skill must appear in exactly one of the two
  lists — never both, never neither.
- Do NOT include any skill that is not in the required skills
  list, even if the candidate has it.
- If you are not confident the candidate has a skill, put it
  in missing_skills.
"""

    try:

        response = post_to_ai(
            OLLAMA_URL,
            json={
                "model": OLLAMA_SKILL_MATCH_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.0,
                },
            },
            timeout=180,
        )

    except requests.exceptions.RequestException:

        return None

    if response.status_code != 200:

        return None

    try:

        result = response.json()

        ai_response = result.get(
            "response",
            "",
        ).strip()

        ai_response = (
            ai_response
            .replace("```json", "")
            .replace("```", "")
            .strip()
        )

        parsed = json.loads(ai_response)

        if (
            isinstance(parsed, dict)
            and "matched_skills" in parsed
            and "missing_skills" in parsed
        ):

            return parsed

    except Exception:

        pass

    try:

        start = ai_response.find("{")
        end = ai_response.rfind("}")

        if start != -1 and end != -1:

            return json.loads(
                ai_response[start:end + 1]
            )

    except Exception:

        pass

    return None


# ============================================================
# ASK CAREERAI (general career advice chat)
# ============================================================

def chat_with_careerai(
    user_message,
    user,
):

    profile_lines = [
        f"Name: {user.full_name}",
    ]

    if user.city:
        profile_lines.append(f"City: {user.city}")

    if user.education:
        profile_lines.append(f"Education: {user.education}")

    if user.skills:
        profile_lines.append(f"Skills: {user.skills}")

    if user.experience_years is not None:
        profile_lines.append(
            f"Years of experience: {user.experience_years}"
        )

    profile_text = "\n".join(profile_lines)

    prompt = f"""
You are CareerAI, a friendly career advisor for job seekers
in Pakistan.

Here is what you know about this user:
{profile_text}

Answer the user's question below. Give practical, specific
career advice (CV tips, interview preparation, skill-building,
career direction, salary expectations in Pakistan, etc).

Important rules:
- Do NOT invent or mention specific job openings, companies
  hiring, or job IDs. You do not have access to the live job
  listings. If the user asks to find them a job, tell them to
  use the search/filters on the CareerAI jobs page instead.
- Keep your answer conversational and reasonably short
  (a few short paragraphs at most).
- Never say you will apply for a job on the user's behalf.

User's question:
{user_message}
"""

    if GROQ_API_KEY:
        try:
            groq_resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": GROQ_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.4,
                },
                timeout=25,
            )
            if groq_resp.status_code == 200:
                groq_reply = groq_resp.json()["choices"][0]["message"]["content"].strip()
                if groq_reply:
                    return groq_reply
        except Exception as e:
            print(f"Groq Chat Error: {e}")

    try:

        response = post_to_ai(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.4,
                },
            },
            timeout=120,
        )

    except requests.exceptions.ConnectionError:

        raise HTTPException(
            status_code=503,
            detail="Ollama is not running. Start Ollama first.",
        )

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="CareerAI took too long to respond.",
        )

    if response.status_code != 200:

        raise HTTPException(
            status_code=500,
            detail="CareerAI could not respond right now.",
        )

    try:

        result = response.json()

        reply = result.get("response", "").strip()

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Invalid response from CareerAI.",
        )

    if not reply:

        raise HTTPException(
            status_code=500,
            detail="CareerAI gave an empty response.",
        )

    return reply


# ============================================================
# AI INTERVIEW PREP
# ============================================================

def generate_interview_prep(job, user):

    candidate_summary = ", ".join(
        filter(
            None,
            [
                user.education,
                user.skills,
                (
                    f"{user.experience_years} years experience"
                    if user.experience_years is not None
                    else None
                ),
            ],
        )
    )

    prompt = f"""
You are CareerAI, helping a candidate prepare for a job
interview in Pakistan.

Job title: {job.title}
Company: {job.company}
Job description: {job.description or "Not provided"}
Required skills: {job.required_skills or "Not specified"}

Candidate background: {candidate_summary or "Not provided"}

Return ONLY valid JSON in exactly this format:

{{
    "likely_questions": [
        "question 1",
        "question 2",
        "question 3",
        "question 4",
        "question 5"
    ],
    "tips": [
        "tip 1",
        "tip 2",
        "tip 3"
    ]
}}

Make the questions specific to this job and this candidate's
background, not generic. Keep tips short and practical.
"""

    try:

        response = post_to_ai(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.3,
                },
            },
            timeout=120,
        )

    except requests.exceptions.RequestException:

        raise HTTPException(
            status_code=503,
            detail="Ollama is not running. Start Ollama first.",
        )

    if response.status_code != 200:

        raise HTTPException(
            status_code=500,
            detail="CareerAI could not generate interview prep.",
        )

    try:

        result = response.json()

        ai_response = result.get(
            "response",
            "",
        ).strip()

        ai_response = (
            ai_response
            .replace("```json", "")
            .replace("```", "")
            .strip()
        )

        return json.loads(ai_response)

    except Exception:

        try:

            start = ai_response.find("{")
            end = ai_response.rfind("}")

            if start != -1 and end != -1:

                return json.loads(
                    ai_response[start:end + 1]
                )

        except Exception:
            pass

        raise HTTPException(
            status_code=500,
            detail="CareerAI returned an unexpected response.",
        )


# ============================================================
# AI CV IMPROVEMENT TIPS (job-specific)
# ============================================================

def generate_cv_improvement_tips(
    job,
    user,
    missing_skills,
):

    missing_text = (
        ", ".join(missing_skills)
        if missing_skills
        else "none identified"
    )

    prompt = f"""
You are CareerAI, helping a candidate improve their CV for a
specific job in Pakistan.

Job title: {job.title}
Required skills: {job.required_skills or "Not specified"}
Skills the candidate appears to be missing for this job:
{missing_text}

Candidate's current skills: {user.skills or "Not provided"}
Candidate's CV text (may be long):
----------------
{(user.experience or "")[:6000]}
----------------

Return ONLY valid JSON in exactly this format:

{{
    "suggestions": [
        "suggestion 1",
        "suggestion 2",
        "suggestion 3",
        "suggestion 4"
    ]
}}

Each suggestion should be a specific, actionable edit the
candidate could make to their CV to look stronger for THIS
job (e.g. "Add a line mentioning your Excel experience under
your last role" rather than generic advice like "improve your
CV"). Do not invent experience the candidate does not have.
"""

    try:

        response = post_to_ai(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.3,
                },
            },
            timeout=120,
        )

    except requests.exceptions.RequestException:

        raise HTTPException(
            status_code=503,
            detail="Ollama is not running. Start Ollama first.",
        )

    if response.status_code != 200:

        raise HTTPException(
            status_code=500,
            detail="CareerAI could not generate CV tips.",
        )

    try:

        result = response.json()

        ai_response = result.get(
            "response",
            "",
        ).strip()

        ai_response = (
            ai_response
            .replace("```json", "")
            .replace("```", "")
            .strip()
        )

        return json.loads(ai_response)

    except Exception:

        try:

            start = ai_response.find("{")
            end = ai_response.rfind("}")

            if start != -1 and end != -1:

                return json.loads(
                    ai_response[start:end + 1]
                )

        except Exception:
            pass

        raise HTTPException(
            status_code=500,
            detail="CareerAI returned an unexpected response.",
        )


# ============================================================
# RECONCILE AI SKILL RESULT
#
# The AI sometimes lists skills that are not actually in the
# job's required skills list (e.g. skills from the candidate's
# own CV). This function throws away anything AI said that
# is not one of the real required skills, so matched/missing
# always stay accurate.
# ============================================================

def reconcile_ai_skill_result(
    required_skills,
    ai_result,
):

    if not ai_result:
        return None

    raw_matched = (
        ai_result.get("matched_skills", [])
        or []
    )

    matched_normalized = {
        normalize_text(skill)
        for skill in raw_matched
    }

    matched_skills = []
    missing_skills = []

    for skill in required_skills:

        skill_normalized = normalize_text(skill)

        is_matched = any(
            skill_normalized == candidate
            or re.search(
                rf"\b{re.escape(skill_normalized)}\b",
                candidate,
            )
            or re.search(
                rf"\b{re.escape(candidate)}\b",
                skill_normalized,
            )
            for candidate in matched_normalized
            if candidate
        )

        if is_matched:

            matched_skills.append(skill)

        else:

            missing_skills.append(skill)

    return {
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
    }


# ============================================================
# HOME
# ============================================================

@app.get("/")
def home():

    return {
        "message": "CareerAI Backend is running!",
        "status": "success",
        "version": "1.0.0",
    }


# ============================================================
# HEALTH
# ============================================================

@app.get("/health")
def health():

    database_status = "connected"

    try:

        with engine.connect() as connection:

            connection.execute(
                text("SELECT 1")
            )

    except Exception as e:

        database_status = f"error: {str(e)}"

    return {
        "status": "healthy"
        if database_status == "connected"
        else "degraded",
        "database": database_status,
        "ollama_model": OLLAMA_MODEL,
    }


# ============================================================
# SIGNUP
# ============================================================

@app.post("/signup")
def signup(user_data: SignupRequest):

    db = SessionLocal()

    try:

        email = user_data.email.strip().lower()

        if not email:

            raise HTTPException(
                status_code=400,
                detail="Email is required",
            )

        email_pattern = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"

        if not re.match(email_pattern, email):

            raise HTTPException(
                status_code=400,
                detail="Please enter a valid email address",
            )

        if not user_data.full_name.strip():

            raise HTTPException(
                status_code=400,
                detail="Full name is required",
            )

        existing_user = (
            db.query(User)
            .filter(User.email == email)
            .first()
        )

        if existing_user:

            raise HTTPException(
                status_code=400,
                detail="Email already registered",
            )

        password_bytes = user_data.password.encode(
            "utf-8"
        )

        if len(password_bytes) < 8:

            raise HTTPException(
                status_code=400,
                detail="Password must be at least 8 bytes",
            )

        if len(password_bytes) > 72:

            raise HTTPException(
                status_code=400,
                detail="Password must not exceed 72 bytes",
            )

        hashed_password = bcrypt.hashpw(
            password_bytes,
            bcrypt.gensalt(),
        ).decode("utf-8")

        new_user = User(
            email=email,
            password_hash=hashed_password,
            full_name=user_data.full_name.strip(),
            phone=(user_data.phone.strip() if user_data.phone else None),
            city=user_data.city,
            education=user_data.education,
            salary_target=user_data.salary_target,
            skills=None,
            experience=None,
        )

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return {
            "message": "Account created successfully",
            "user_id": new_user.id,
            "email": new_user.email,
        }

    finally:

        db.close()


# ============================================================
# LOGIN
# ============================================================

@app.post("/login")
def login(user_data: LoginRequest):

    db = SessionLocal()

    try:

        email = user_data.email.strip().lower()

        now = datetime.now(timezone.utc)

        attempt_info = LOGIN_ATTEMPTS.get(email)

        if (
            attempt_info
            and attempt_info["locked_until"]
            and attempt_info["locked_until"] > now
        ):

            minutes_left = max(
                1,
                int(
                    (
                        attempt_info["locked_until"] - now
                    ).total_seconds()
                    / 60
                ),
            )

            raise HTTPException(
                status_code=429,
                detail=(
                    f"Too many failed login attempts. "
                    f"Try again in {minutes_left} minute(s)."
                ),
            )

        user = (
            db.query(User)
            .filter(User.email == email)
            .first()
        )

        password_ok = False

        if user:

            password_bytes = user_data.password.encode(
                "utf-8"
            )

            stored_password = (
                user.password_hash.encode("utf-8")
            )

            password_ok = bcrypt.checkpw(
                password_bytes,
                stored_password,
            )

        if not user or not password_ok:

            record_failed_login(email)

            raise HTTPException(
                status_code=401,
                detail="Invalid email or password",
            )

        # Successful login clears any failed-attempt record
        LOGIN_ATTEMPTS.pop(email, None)

        access_token = create_access_token(
            user.id,
            user.email,
        )

        return {
            "message": "Login successful",
            "access_token": access_token,
            "token_type": "bearer",
            "user_id": user.id,
            "email": user.email,
            "full_name": user.full_name,
        }

    finally:

        db.close()


# ============================================================
# CURRENT USER
# ============================================================

@app.get("/me")
def get_my_profile(
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        return {
            "user_id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "phone": user.phone,
            "city": user.city,
            "education": user.education,
            "salary_target": user.salary_target,
            "skills": user.skills,
            "experience": user.experience,
            "experience_years": user.experience_years,
            "is_premium": bool(user.is_premium),
        }

    finally:

        db.close()


# ============================================================
# ACTIVATE PRO SUBSCRIPTION (AUTOMATIC VIA TRANSACTION ID)
# ============================================================

class ActivateProRequest(BaseModel):
    transaction_id: str
    plan: str | None = "CareerAI Pro Monthly"


@app.post("/subscription/activate")
def activate_pro_subscription(
    data: ActivateProRequest,
    user_id: int = Depends(get_current_user),
):
    trx_id = data.transaction_id.strip()

    if len(trx_id) < 6:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid Transaction / Reference ID (at least 6 characters).",
        )

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        user.is_premium = True
        db.commit()
        db.refresh(user)

        return {
            "message": "Pro Activated Successfully! Welcome to CareerAI Pro.",
            "is_premium": True,
            "transaction_id": trx_id,
            "plan": data.plan,
        }
    finally:
        db.close()


# ============================================================
# UPDATE PROFILE
# ============================================================

@app.put("/profile")
def update_profile(
    profile_data: ProfileUpdateRequest,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        if (
            profile_data.salary_target is not None
            and profile_data.salary_target < 0
        ):

            raise HTTPException(
                status_code=400,
                detail="Salary target cannot be negative",
            )

        if (
            profile_data.experience_years is not None
            and profile_data.experience_years < 0
        ):

            raise HTTPException(
                status_code=400,
                detail="Years of experience cannot be negative",
            )

        if profile_data.full_name is not None:

            user.full_name = (
                profile_data.full_name.strip()
            )

        if profile_data.phone is not None:

            user.phone = (
                profile_data.phone.strip() or None
            )

        if profile_data.city is not None:

            user.city = profile_data.city.strip()

        if profile_data.education is not None:

            user.education = (
                profile_data.education.strip()
            )

        if profile_data.salary_target is not None:

            user.salary_target = (
                profile_data.salary_target
            )

        if profile_data.skills is not None:

            user.skills = profile_data.skills.strip()

        if profile_data.experience is not None:

            user.experience = (
                profile_data.experience.strip()
            )

        if profile_data.experience_years is not None:

            user.experience_years = (
                profile_data.experience_years
            )


        db.commit()
        db.refresh(user)

        return {
            "message": "Profile updated successfully",
            "user_id": user.id,
            "full_name": user.full_name,
            "city": user.city,
            "education": user.education,
            "salary_target": user.salary_target,
            "skills": user.skills,
            "experience": user.experience,
            "experience_years": user.experience_years,
        }

    finally:

        db.close()


# ============================================================
# UPLOAD CV
# ============================================================

@app.post("/upload-cv")
async def upload_cv(
    file: UploadFile = File(...),
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        if not file.filename:

            raise HTTPException(
                status_code=400,
                detail="No file selected",
            )

        original_filename = file.filename

        extension = Path(
            original_filename
        ).suffix.lower()

        if extension not in [".pdf", ".docx"]:

            raise HTTPException(
                status_code=400,
                detail="Only PDF and DOCX CV files are supported",
            )

        file_content = await file.read()

        if not file_content:

            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty",
            )

        if len(file_content) > 5 * 1024 * 1024:

            raise HTTPException(
                status_code=400,
                detail="CV file must be smaller than 5 MB",
            )

        timestamp = datetime.now().strftime(
            "%Y%m%d%H%M%S%f"
        )

        safe_filename = (
            f"user_{user_id}_{timestamp}{extension}"
        )

        file_path = UPLOAD_DIR / safe_filename

        with open(file_path, "wb") as buffer:

            buffer.write(file_content)

        try:

            if extension == ".pdf":

                extracted_text = extract_pdf_text(
                    file_path
                )

            else:

                extracted_text = extract_docx_text(
                    file_path
                )

        except Exception as e:

            if file_path.exists():
                file_path.unlink()

            raise HTTPException(
                status_code=400,
                detail=f"Could not read CV file: {str(e)}",
            )

        if not extracted_text.strip():

            if file_path.exists():
                file_path.unlink()

            raise HTTPException(
                status_code=400,
                detail="Could not extract text from this CV",
            )

        user.experience = extracted_text

        db.commit()

        return {
            "message": "CV uploaded successfully",
            "user_id": user.id,
            "filename": original_filename,
            "saved_filename": safe_filename,
            "file_type": extension.replace(".", ""),
            "text_length": len(extracted_text),
            "text_preview": extracted_text[:1000],
        }

    finally:

        db.close()


# ============================================================
# ANALYZE CV
# ============================================================

@app.post("/analyze-cv")
def analyze_cv(
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        cv_text = user.experience

        if not cv_text or not cv_text.strip():

            raise HTTPException(
                status_code=400,
                detail="No CV text found. Upload a CV first.",
            )

        if (
            not user.is_premium
            and user.cv_analysis_count >= FREE_CV_ANALYSIS_LIMIT
        ):

            raise HTTPException(
                status_code=403,
                detail=(
                    f"Free plan allows {FREE_CV_ANALYSIS_LIMIT} "
                    f"CV analysis. Upgrade to Premium to "
                    f"re-analyze your CV anytime."
                ),
            )

        analysis = analyze_with_ollama(
            cv_text[:15000]
        )

        user.cv_analysis_count += 1
        db.commit()

        # Save detected skills back to profile
        if isinstance(analysis, dict):

            skills = analysis.get("skills")

            if isinstance(skills, list):

                cleaned_skills = [
                    str(skill).strip()
                    for skill in skills
                    if str(skill).strip()
                ]

                if cleaned_skills:

                    user.skills = ", ".join(
                        cleaned_skills
                    )

                    db.commit()

        return {
            "message": "CV analyzed successfully",
            "user_id": user.id,
            "analysis": analysis,
        }

    finally:

        db.close()


# ============================================================
# NORMALIZE TEXT
# ============================================================

def normalize_text(value):

    if not value:
        return ""

    value = str(value).lower()

    aliases = {

        # Marketing
        "facebook advertising": "facebook ads",
        "facebook advertisement": "facebook ads",
        "facebook ads manager": "facebook ads",
        "meta ads": "facebook ads",

        "social media management":
            "social media marketing",

        "social media manager":
            "social media marketing",

        "social media handling":
            "social media marketing",

        # Sales
        "sales representative": "sales",
        "sales executive": "sales",
        "business development": "sales",
        "business development executive": "sales",

        # Customer service
        "customer support": "customer service",
        "client service": "customer service",
        "customer care": "customer service",

        # Leads
        "lead gen": "lead generation",

        # Communication
        "communication skills": "communication",

        # Microsoft
        "ms office": "microsoft office",
        "microsoft word": "microsoft office",
        "microsoft excel": "microsoft office",

        # Design
        "graphic designing": "graphic design",
        "graphics designing": "graphic design",

        # Content
        "content writing": "content creation",
        "copywriting": "content creation",

        # Education
        "matriculation": "matric",
        "secondary school": "matric",
        "secondary education": "matric",
        "intermediate": "inter",
        "higher secondary": "inter",

        # E-commerce
        "e commerce": "ecommerce",
        "e-commerce": "ecommerce",
    }

    for old, new in aliases.items():

        value = value.replace(
            old,
            new,
        )

    value = re.sub(
        r"[^a-z0-9+#.\s-]",
        " ",
        value,
    )

    value = re.sub(
        r"\s+",
        " ",
        value,
    )

    return value.strip()


# ============================================================
# SKILL GROUPS
# ============================================================

SKILL_GROUPS = {

    "sales": {
        "sales",
        "sales executive",
        "sales representative",
        "business development",
        "business development executive",
    },

    "digital marketing": {
        "digital marketing",
        "online marketing",
        "internet marketing",
    },

    "facebook ads": {
        "facebook ads",
        "facebook advertising",
        "meta ads",
        "facebook marketing",
    },

    "social media marketing": {
        "social media marketing",
        "social media management",
        "social media",
        "social media manager",
    },

    "customer service": {
        "customer service",
        "customer support",
        "customer care",
        "client service",
    },

    "lead generation": {
        "lead generation",
        "lead gen",
        "lead generation specialist",
    },

    "communication": {
        "communication",
        "communication skills",
        "verbal communication",
        "written communication",
    },

    "microsoft office": {
        "microsoft office",
        "ms office",
        "microsoft word",
        "microsoft excel",
    },

    "content creation": {
        "content creation",
        "content writing",
        "copywriting",
    },

    "graphic design": {
        "graphic design",
        "graphic designing",
        "graphics designing",
    },

    "ecommerce": {
        "ecommerce",
        "e-commerce",
        "online store",
        "shopify",
    },

    "data entry": {
        "data entry",
        "data input",
    },

    "seo": {
        "seo",
        "search engine optimization",
    },
}


def get_skill_group(skill):

    normalized = normalize_text(skill)

    for group, aliases in SKILL_GROUPS.items():

        normalized_aliases = {
            normalize_text(alias)
            for alias in aliases
        }

        if normalized in normalized_aliases:
            return group

        if normalized == group:
            return group

    return normalized


# ============================================================
# SKILL PRESENT
# ============================================================

def skill_present(
    skill,
    candidate_text,
):

    skill_group = get_skill_group(skill)

    candidate_text = normalize_text(
        candidate_text
    )

    aliases = SKILL_GROUPS.get(
        skill_group,
        {skill_group},
    )

    for alias in aliases:

        alias_normalized = normalize_text(alias)

        if not alias_normalized:
            continue

        if re.search(
            rf"\b{re.escape(alias_normalized)}\b",
            candidate_text,
        ):

            return True

    normalized_skill = normalize_text(skill)

    if not normalized_skill:
        return False

    if re.search(
        rf"\b{re.escape(normalized_skill)}\b",
        candidate_text,
    ):

        return True

    words = [
        word
        for word in normalized_skill.split()
        if len(word) > 2
    ]

    if len(words) >= 2:

        found = sum(
            1
            for word in words
            if re.search(
                rf"\b{re.escape(word)}\b",
                candidate_text,
            )
        )

        return found >= max(
            1,
            len(words) - 1,
        )

    return False


# ============================================================
# PARSE REQUIRED SKILLS
# ============================================================

def parse_skills(required_skills):

    if not required_skills:
        return []

    parts = re.split(
        r",|\n|/|\|",
        str(required_skills),
    )

    result = []

    for skill in parts:

        skill = skill.strip()

        if skill:
            result.append(skill)

    return result


# ============================================================
# EDUCATION MATCH
# ============================================================

def calculate_education_score(
    candidate_education,
    required_education,
):

    candidate = normalize_text(
        candidate_education
    )

    required = normalize_text(
        required_education
    )

    if not required:
        return 15

    if not candidate:
        return 0

    if required in candidate:
        return 15

    education_levels = {

        "primary": 1,
        "middle": 2,
        "matric": 3,
        "inter": 4,
        "bachelor": 5,
        "master": 6,
        "phd": 7,
    }

    candidate_level = 0
    required_level = 0

    for level, value in education_levels.items():

        if level in candidate:

            candidate_level = max(
                candidate_level,
                value,
            )

        if level in required:

            required_level = max(
                required_level,
                value,
            )

    if (
        candidate_level > 0
        and required_level > 0
    ):

        if candidate_level >= required_level:
            return 15

        if candidate_level == required_level - 1:
            return 8

    return 0


# ============================================================
# LOCATION MATCH
# ============================================================

def calculate_location_score(
    candidate_city,
    job_city,
):

    candidate = normalize_text(
        candidate_city
    )

    job = normalize_text(
        job_city
    )

    if not candidate or not job:
        return 7.5

    if candidate == job:
        return 15

    if candidate in job or job in candidate:
        return 12

    if "remote" in job:
        return 15

    return 5


# ============================================================
# ROLE RELEVANCE
# ============================================================

def calculate_role_relevance(
    user,
    job,
):

    candidate_text = normalize_text(
        " ".join(
            [
                user.full_name or "",
                user.skills or "",
                user.experience or "",
            ]
        )
    )

    job_text = normalize_text(
        " ".join(
            [
                job.title or "",
                job.description or "",
            ]
        )
    )

    keywords = [

        "sales",
        "marketing",
        "digital marketing",
        "facebook ads",
        "social media",
        "customer service",
        "lead generation",
        "content",
        "graphic design",
        "data entry",
        "seo",
        "ecommerce",
    ]

    matches = 0
    total = 0

    for keyword in keywords:

        if keyword in job_text:

            total += 1

            if keyword in candidate_text:

                matches += 1

    if total == 0:
        return 5

    return round(
        (matches / total) * 10,
        2,
    )


# ============================================================
# JOB MATCH ENGINE
# ============================================================

def calculate_job_match(
    user,
    job,
    ai_skill_result=None,
):

    candidate_text = " ".join(
        [
            user.full_name or "",
            user.city or "",
            user.education or "",
            user.skills or "",
            user.experience or "",
        ]
    )

    required_skills = parse_skills(
        job.required_skills
    )

    ai_powered = ai_skill_result is not None

    matched_skills = []
    missing_skills = []

    # --------------------------------------------------------
    # SKILLS = 65 (AI-powered, when available)
    # --------------------------------------------------------

    if ai_powered:

        matched_skills = list(
            ai_skill_result.get(
                "matched_skills",
                [],
            )
        )

        missing_skills = list(
            ai_skill_result.get(
                "missing_skills",
                [],
            )
        )

        if required_skills:

            skill_score = (
                len(matched_skills)
                / len(required_skills)
            ) * 65

        else:

            skill_score = 65

    elif required_skills:

        for skill in required_skills:

            if skill_present(
                skill,
                candidate_text,
            ):

                matched_skills.append(skill)

            else:

                missing_skills.append(skill)

        skill_score = (
            len(matched_skills)
            / len(required_skills)
        ) * 65

    else:

        skill_score = 65

    # --------------------------------------------------------
    # EDUCATION = 15
    # --------------------------------------------------------

    education_score = calculate_education_score(
        user.education,
        job.education_required,
    )

    # --------------------------------------------------------
    # LOCATION = 15
    # --------------------------------------------------------

    location_score = calculate_location_score(
        user.city,
        job.city,
    )

    # --------------------------------------------------------
    # ROLE = 10
    # --------------------------------------------------------

    role_score = calculate_role_relevance(
        user,
        job,
    )

    # --------------------------------------------------------
    # EXPERIENCE = 5
    # --------------------------------------------------------

    required_years = job.min_experience_years

    candidate_years = user.experience_years

    if required_years is None or required_years == 0:

        experience_score = 5

    elif candidate_years is None:

        experience_score = 0

    elif candidate_years >= required_years:

        experience_score = 5

    elif candidate_years >= required_years - 1:

        experience_score = 2

    else:

        experience_score = 0

    # --------------------------------------------------------
    # TOTAL
    # --------------------------------------------------------

    raw_score = (
        skill_score
        + education_score
        + location_score
        + role_score
        + experience_score
    )

    score = round(
        (raw_score / 110) * 100
    )

    score = max(
        0,
        min(100, score),
    )

    # --------------------------------------------------------
    # MATCH LEVEL
    # --------------------------------------------------------

    if score >= 80:

        match_level = "Excellent Match"

    elif score >= 65:

        match_level = "Strong Match"

    elif score >= 50:

        match_level = "Good Match"

    elif score >= 35:

        match_level = "Partial Match"

    else:

        match_level = "Low Match"

    # --------------------------------------------------------
    # REASON
    # --------------------------------------------------------

    matched_text = (
        ", ".join(matched_skills[:8])
        if matched_skills
        else "none"
    )

    missing_text = (
        ", ".join(missing_skills[:8])
        if missing_skills
        else "none"
    )

    reason = (
        f"{match_level}. "
        f"Matched skills: {matched_text}. "
        f"Skills to improve: {missing_text}."
    )

    if ai_powered:

        reason += (
            " (Skills checked by AI, including related/"
            "equivalent skills.)"
        )

    candidate_city = normalize_text(
        user.city
    )

    job_city = normalize_text(
        job.city
    )

    if candidate_city and job_city:

        if candidate_city == job_city:

            reason += (
                f" Location matches: {job.city}."
            )

        elif "remote" in job_city:

            reason += (
                " This position is remote."
            )

    if job.education_required:

        reason += (
            f" Education requirement: "
            f"{job.education_required}."
        )

    if required_years is not None:

        if candidate_years is not None:

            reason += (
                f" Experience: you have "
                f"{candidate_years} year(s), "
                f"job requires {required_years}+."
            )

        else:

            reason += (
                f" Job requires {required_years}+ "
                f"years experience (not set on your profile)."
            )

    return {

        "job_id": job.id,

        "title": job.title,

        "company": job.company,

        "city": job.city,

        "description": job.description,

        "required_skills": job.required_skills,

        "education_required":
            job.education_required,

        "salary_min": job.salary_min,

        "salary_max": job.salary_max,

        "job_type": job.job_type,

        "match_score": score,

        "match_level": match_level,

        "matched_skills": matched_skills,

        "missing_skills": missing_skills,

        "reason": reason,

        "ai_powered": ai_powered,
    }


# ============================================================
# JOBS
# ============================================================

@app.post("/jobs")
def create_job(
    job_data: JobCreateRequest,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        if not job_data.title.strip():

            raise HTTPException(
                status_code=400,
                detail="Job title is required",
            )

        if not job_data.company.strip():

            raise HTTPException(
                status_code=400,
                detail="Company name is required",
            )

        if (
            job_data.min_experience_years is not None
            and job_data.min_experience_years < 0
        ):

            raise HTTPException(
                status_code=400,
                detail="Minimum experience cannot be negative",
            )

        if (
            job_data.salary_min is not None
            and job_data.salary_min < 0
        ):

            raise HTTPException(
                status_code=400,
                detail="Minimum salary cannot be negative",
            )

        if (
            job_data.salary_max is not None
            and job_data.salary_max < 0
        ):

            raise HTTPException(
                status_code=400,
                detail="Maximum salary cannot be negative",
            )

        if (
            job_data.salary_min is not None
            and job_data.salary_max is not None
            and job_data.salary_min > job_data.salary_max
        ):

            raise HTTPException(
                status_code=400,
                detail="Minimum salary cannot be greater than maximum salary",
            )

        new_job = Job(
            title=job_data.title.strip(),
            company=job_data.company.strip(),
            city=job_data.city,
            description=job_data.description,
            required_skills=job_data.required_skills,
            education_required=job_data.education_required,
            min_experience_years=job_data.min_experience_years,
            salary_min=job_data.salary_min,
            salary_max=job_data.salary_max,
            job_type=job_data.job_type,
            posted_by_user_id=user_id,
        )

        db.add(new_job)
        db.commit()
        db.refresh(new_job)

        return {
            "message": "Job created successfully",
            "id": new_job.id,
            "title": new_job.title,
            "company": new_job.company,
        }

    finally:

        db.close()


@app.get("/jobs")
def get_jobs(
    city: str | None = None,
    job_type: str | None = None,
    search: str | None = None,
):

    db = SessionLocal()

    try:

        query = db.query(Job)

        if city:

            query = query.filter(
                Job.city.ilike(f"%{city}%")
            )

        if job_type:

            query = query.filter(
                Job.job_type.ilike(f"%{job_type}%")
            )

        if search:

            search_pattern = f"%{search}%"

            query = query.filter(
                Job.title.ilike(search_pattern)
                | Job.company.ilike(search_pattern)
                | Job.description.ilike(search_pattern)
                | Job.required_skills.ilike(search_pattern)
            )

        jobs = (
            query
            .order_by(Job.created_at.desc())
            .all()
        )

        return {

            "total": len(jobs),

            "jobs": [

                {
                    "id": job.id,
                    "title": job.title,
                    "company": job.company,
                    "city": job.city,
                    "description": job.description,
                    "required_skills":
                        job.required_skills,
                    "education_required":
                        job.education_required,
                    "salary_min":
                        job.salary_min,
                    "salary_max":
                        job.salary_max,
                    "job_type":
                        job.job_type,
                    "created_at":
                        job.created_at,
                }

                for job in jobs
            ],
        }

    finally:

        db.close()


# ============================================================
# SINGLE JOB
# ============================================================

@app.get("/jobs/{job_id}")
def get_job(job_id: int):

    db = SessionLocal()

    try:

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        return {

            "id": job.id,
            "title": job.title,
            "company": job.company,
            "city": job.city,
            "description": job.description,
            "required_skills":
                job.required_skills,
            "education_required":
                job.education_required,
            "salary_min":
                job.salary_min,
            "salary_max":
                job.salary_max,
            "job_type":
                job.job_type,
            "min_experience_years":
                job.min_experience_years,
            "posted_by_user_id":
                job.posted_by_user_id,
            "created_at":
                job.created_at,
        }

    finally:

        db.close()


# ============================================================
# JOB MATCHES
# ============================================================

@app.post("/job-matches")
def get_job_matches(
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        jobs = db.query(Job).all()

        if not jobs:

            return {
                "total": 0,
                "matches": [],
            }

        matches = []

        for job in jobs:

            match = calculate_job_match(
                user,
                job,
            )

            matches.append(match)

        matches.sort(
            key=lambda item:
                item["match_score"],
            reverse=True,
        )

        return {
            "total": len(matches),
            "matches": matches,
        }

    finally:

        db.close()


# ============================================================
# RECOMMENDED FOR YOU
#
# Top matching jobs for the logged-in user, ranked by the same
# matching engine used elsewhere. Powers a "Recommended For You"
# section without the user having to search.
# ============================================================

@app.get("/recommended-jobs")
def get_recommended_jobs(
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        jobs = db.query(Job).all()

        if not jobs:

            return {
                "total": 0,
                "recommendations": [],
            }

        matches = []

        for job in jobs:

            match = calculate_job_match(
                user,
                job,
            )

            matches.append(match)

        matches.sort(
            key=lambda item:
                item["match_score"],
            reverse=True,
        )

        top_matches = matches[:5]

        return {
            "total": len(top_matches),
            "recommendations": top_matches,
        }

    finally:

        db.close()


# ============================================================
# SINGLE JOB MATCH
# ============================================================

@app.get("/jobs/{job_id}/match")
def get_single_job_match(
    job_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        return calculate_job_match(
            user,
            job,
        )

    finally:

        db.close()


# ============================================================
# INTERVIEW PREP
# ============================================================

@app.get("/jobs/{job_id}/interview-prep")
def get_interview_prep(
    job_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        prep = generate_interview_prep(job, user)

        return prep

    finally:

        db.close()


# ============================================================
# JOB-SPECIFIC CV IMPROVEMENT TIPS
# ============================================================

@app.get("/jobs/{job_id}/cv-improvement")
def get_cv_improvement(
    job_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        candidate_text = " ".join(
            [
                user.full_name or "",
                user.city or "",
                user.education or "",
                user.skills or "",
                user.experience or "",
            ]
        )

        required_skills = parse_skills(
            job.required_skills
        )

        missing_skills = [
            skill
            for skill in required_skills
            if not skill_present(skill, candidate_text)
        ]

        tips = generate_cv_improvement_tips(
            job,
            user,
            missing_skills,
        )

        return tips

    finally:

        db.close()


# ============================================================
# APPLY TO JOB
# ============================================================

@app.post("/jobs/{job_id}/apply")
def apply_to_job(
    job_id: int,
    application_data: ApplyJobRequest,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        if job.posted_by_user_id == user_id:

            raise HTTPException(
                status_code=400,
                detail="You cannot apply to your own job posting.",
            )

        existing_application = (
            db.query(Application)
            .filter(
                Application.user_id == user_id,
                Application.job_id == job_id,
            )
            .first()
        )

        if existing_application:

            raise HTTPException(
                status_code=400,
                detail="You have already applied to this job.",
            )

        if not user.is_premium:

            month_start = datetime.now(
                timezone.utc
            ).replace(
                day=1,
                hour=0,
                minute=0,
                second=0,
                microsecond=0,
            )

            applications_this_month = (
                db.query(Application)
                .filter(
                    Application.user_id == user_id,
                    Application.created_at >= month_start,
                )
                .count()
            )

            if applications_this_month >= FREE_APPLICATION_LIMIT:

                raise HTTPException(
                    status_code=403,
                    detail=(
                        f"Free plan allows {FREE_APPLICATION_LIMIT} "
                        f"applications per month. Upgrade to "
                        f"Premium for unlimited applications."
                    ),
                )

        new_application = Application(
            user_id=user_id,
            job_id=job_id,
            status="Applied",
            cover_letter=(
                application_data.cover_letter
            ),
        )

        db.add(new_application)
        db.commit()
        db.refresh(new_application)

        return {

            "message": "Application submitted successfully",

            "application_id":
                new_application.id,

            "job_id":
                job.id,

            "job_title":
                job.title,

            "company":
                job.company,

            "status":
                new_application.status,

            "created_at":
                new_application.created_at,
        }

    finally:

        db.close()


# ============================================================
# SAVE JOB
# ============================================================

@app.post("/jobs/{job_id}/save")
def save_job(
    job_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        existing = (
            db.query(SavedJob)
            .filter(
                SavedJob.user_id == user_id,
                SavedJob.job_id == job_id,
            )
            .first()
        )

        if existing:

            return {
                "message": "Job already saved",
                "job_id": job_id,
            }

        if not user.is_premium:

            saved_count = (
                db.query(SavedJob)
                .filter(SavedJob.user_id == user_id)
                .count()
            )

            if saved_count >= FREE_SAVED_JOBS_LIMIT:

                raise HTTPException(
                    status_code=403,
                    detail=(
                        f"Free plan allows saving up to "
                        f"{FREE_SAVED_JOBS_LIMIT} jobs. Upgrade "
                        f"to Premium for unlimited saved jobs."
                    ),
                )

        new_saved = SavedJob(
            user_id=user_id,
            job_id=job_id,
        )

        db.add(new_saved)
        db.commit()

        return {
            "message": "Job saved",
            "job_id": job_id,
        }

    finally:

        db.close()


@app.delete("/jobs/{job_id}/save")
def unsave_job(
    job_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        saved = (
            db.query(SavedJob)
            .filter(
                SavedJob.user_id == user_id,
                SavedJob.job_id == job_id,
            )
            .first()
        )

        if saved:

            db.delete(saved)
            db.commit()

        return {
            "message": "Job unsaved",
            "job_id": job_id,
        }

    finally:

        db.close()


@app.get("/saved-jobs")
def get_saved_jobs(
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        saved_rows = (
            db.query(SavedJob)
            .filter(SavedJob.user_id == user_id)
            .order_by(SavedJob.created_at.desc())
            .all()
        )

        results = []

        for row in saved_rows:

            job = (
                db.query(Job)
                .filter(Job.id == row.job_id)
                .first()
            )

            if job:

                results.append({
                    "saved_id": row.id,
                    "job_id": job.id,
                    "title": job.title,
                    "company": job.company,
                    "city": job.city,
                    "job_type": job.job_type,
                    "salary_min": job.salary_min,
                    "salary_max": job.salary_max,
                    "saved_at": row.created_at,
                })

        return {
            "total": len(results),
            "saved_jobs": results,
        }

    finally:

        db.close()


# ============================================================
# MY APPLICATIONS
# ============================================================

@app.get("/applications")
def get_my_applications(
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        applications = (
            db.query(Application)
            .filter(
                Application.user_id == user_id
            )
            .order_by(
                Application.created_at.desc()
            )
            .all()
        )

        results = []

        for application in applications:

            job = (
                db.query(Job)
                .filter(
                    Job.id == application.job_id
                )
                .first()
            )

            results.append({

                "application_id":
                    application.id,

                "job_id":
                    application.job_id,

                "job_title":
                    job.title if job else None,

                "company":
                    job.company if job else None,

                "city":
                    job.city if job else None,

                "job_type":
                    job.job_type if job else None,

                "status":
                    application.status,

                "cover_letter":
                    application.cover_letter,

                "created_at":
                    application.created_at,
            })

        return {

            "total": len(results),

            "applications": results,
        }

    finally:

        db.close()


# ============================================================
# SINGLE APPLICATION
# ============================================================

@app.get("/applications/{application_id}")
def get_application(
    application_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        application = (
            db.query(Application)
            .filter(
                Application.id == application_id,
                Application.user_id == user_id,
            )
            .first()
        )

        if not application:

            raise HTTPException(
                status_code=404,
                detail="Application not found",
            )

        job = (
            db.query(Job)
            .filter(
                Job.id == application.job_id
            )
            .first()
        )

        return {

            "application_id":
                application.id,

            "job_id":
                application.job_id,

            "job_title":
                job.title if job else None,

            "company":
                job.company if job else None,

            "city":
                job.city if job else None,

            "status":
                application.status,

            "cover_letter":
                application.cover_letter,

            "created_at":
                application.created_at,
        }

    finally:

        db.close()


# ============================================================
# ASK CAREERAI (CHAT)
# ============================================================

@app.post("/chat")
def ask_careerai(
    chat_data: ChatRequest,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        user = (
            db.query(User)
            .filter(User.id == user_id)
            .first()
        )

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        if not chat_data.message.strip():

            raise HTTPException(
                status_code=400,
                detail="Message cannot be empty",
            )

        if not user.is_premium:

            today_str = datetime.now(
                timezone.utc
            ).strftime("%Y-%m-%d")

            if user.chat_count_date != today_str:

                user.chat_count_date = today_str
                user.chat_count_today = 0

            if user.chat_count_today >= FREE_CHAT_DAILY_LIMIT:

                db.commit()

                raise HTTPException(
                    status_code=403,
                    detail=(
                        f"Free plan allows "
                        f"{FREE_CHAT_DAILY_LIMIT} CareerAI "
                        f"messages per day. Upgrade to Premium "
                        f"for unlimited chat."
                    ),
                )

        reply = chat_with_careerai(
            chat_data.message.strip(),
            user,
        )

        if not user.is_premium:

            user.chat_count_today += 1

        db.commit()

        return {
            "reply": reply,
        }

    finally:

        db.close()


# ============================================================
# MY POSTED JOBS
# ============================================================

@app.get("/my-jobs")
def get_my_posted_jobs(
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        jobs = (
            db.query(Job)
            .filter(Job.posted_by_user_id == user_id)
            .order_by(Job.created_at.desc())
            .all()
        )

        results = []

        for job in jobs:

            applicant_count = (
                db.query(Application)
                .filter(Application.job_id == job.id)
                .count()
            )

            results.append({
                "id": job.id,
                "title": job.title,
                "company": job.company,
                "city": job.city,
                "job_type": job.job_type,
                "created_at": job.created_at,
                "applicant_count": applicant_count,
            })

        return {
            "total": len(results),
            "jobs": results,
        }

    finally:

        db.close()


# ============================================================
# JOB APPLICANTS (only for the job's poster)
# ============================================================

@app.get("/jobs/{job_id}/applicants")
def get_job_applicants(
    job_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        if job.posted_by_user_id != user_id:

            raise HTTPException(
                status_code=403,
                detail="You did not post this job",
            )

        applications = (
            db.query(Application)
            .filter(Application.job_id == job_id)
            .order_by(Application.created_at.desc())
            .all()
        )

        results = []

        for app_row in applications:

            applicant = (
                db.query(User)
                .filter(User.id == app_row.user_id)
                .first()
            )

            if not applicant:
                continue

            match_data = calculate_job_match(applicant, job)
            match_score = match_data.get("match_score", 0)
            match_level = match_data.get("match_level", "Good Match")
            matched_skills = match_data.get("matched_skills", [])
            missing_skills = match_data.get("missing_skills", [])

            results.append({
                "application_id": app_row.id,
                "full_name": applicant.full_name,
                "email": applicant.email,
                "city": applicant.city,
                "education": applicant.education,
                "skills": applicant.skills,
                "experience_years": applicant.experience_years,
                "status": app_row.status,
                "applied_at": app_row.created_at,
                "match_score": match_score,
                "match_level": match_level,
                "matched_skills": matched_skills,
                "missing_skills": missing_skills,
            })

        # Sort applicants so the best matching candidates appear first
        results.sort(key=lambda x: x.get("match_score", 0), reverse=True)

        return {
            "job_title": job.title,
            "total": len(results),
            "applicants": results,
        }

    finally:

        db.close()


# ============================================================
# UPDATE APPLICATION STATUS (only for the job's poster)
# ============================================================

class ApplicationStatusUpdateRequest(BaseModel):
    status: str


@app.patch("/applications/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatusUpdateRequest,
    user_id: int = Depends(get_current_user),
):
    allowed_statuses = ["Applied", "Reviewed", "Shortlisted", "Rejected", "Hired"]
    new_status = data.status.strip().title()

    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(allowed_statuses)}",
        )

    db = SessionLocal()
    try:
        application = (
            db.query(Application)
            .filter(Application.id == application_id)
            .first()
        )
        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found",
            )

        job = (
            db.query(Job)
            .filter(Job.id == application.job_id)
            .first()
        )
        if not job or job.posted_by_user_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to update applications for this job",
            )

        application.status = new_status
        db.commit()
        db.refresh(application)

        return {
            "message": f"Application status updated to {new_status}",
            "application_id": application.id,
            "status": application.status,
        }

    finally:
        db.close()


# ============================================================
# EDIT / DELETE JOB (only for the job's poster)
# ============================================================

@app.put("/jobs/{job_id}")
def update_job(
    job_id: int,
    job_data: JobCreateRequest,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        if job.posted_by_user_id != user_id:

            raise HTTPException(
                status_code=403,
                detail="You did not post this job",
            )

        if not job_data.title.strip():

            raise HTTPException(
                status_code=400,
                detail="Job title is required",
            )

        if not job_data.company.strip():

            raise HTTPException(
                status_code=400,
                detail="Company name is required",
            )

        if (
            job_data.salary_min is not None
            and job_data.salary_max is not None
            and job_data.salary_min > job_data.salary_max
        ):

            raise HTTPException(
                status_code=400,
                detail="Minimum salary cannot be greater than maximum salary",
            )

        job.title = job_data.title.strip()
        job.company = job_data.company.strip()
        job.city = job_data.city
        job.description = job_data.description
        job.required_skills = job_data.required_skills
        job.education_required = job_data.education_required
        job.min_experience_years = job_data.min_experience_years
        job.salary_min = job_data.salary_min
        job.salary_max = job_data.salary_max
        job.job_type = job_data.job_type

        db.commit()

        return {
            "message": "Job updated successfully",
            "id": job.id,
        }

    finally:

        db.close()


@app.delete("/jobs/{job_id}")
def delete_job(
    job_id: int,
    user_id: int = Depends(get_current_user),
):

    db = SessionLocal()

    try:

        job = (
            db.query(Job)
            .filter(Job.id == job_id)
            .first()
        )

        if not job:

            raise HTTPException(
                status_code=404,
                detail="Job not found",
            )

        if job.posted_by_user_id != user_id:

            raise HTTPException(
                status_code=403,
                detail="You did not post this job",
            )

        db.query(SavedJob).filter(
            SavedJob.job_id == job_id
        ).delete()

        db.query(Application).filter(
            Application.job_id == job_id
        ).delete()

        db.delete(job)
        db.commit()

        return {
            "message": "Job deleted successfully",
        }

    finally:

        db.close()

