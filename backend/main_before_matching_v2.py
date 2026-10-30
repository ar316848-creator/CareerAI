import os
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import bcrypt
import requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from pydantic import BaseModel
from pypdf import PdfReader
from docx import Document

from database import engine, SessionLocal
from models import Base, User


# ============================================================
# CONFIG
# ============================================================

load_dotenv(override=True)

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

if not JWT_SECRET_KEY:
    raise RuntimeError(
        "JWT_SECRET_KEY is missing from .env. "
        "Add it on a separate line."
    )

JWT_ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
OLLAMA_MODEL = "qwen2.5:3b"

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


# ============================================================
# APP
# ============================================================

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CareerAI Backend",
    description="Pakistan-focused AI Career and Job Matching Backend"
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


# ============================================================
# JWT
# ============================================================

def create_access_token(user_id: int, email: str):

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": expire
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    token = credentials.credentials

    try:

        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = payload.get("sub")

        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token"
            )

        return int(user_id)

    except (JWTError, ValueError):

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )


# ============================================================
# CV TEXT EXTRACTION
# ============================================================

def extract_pdf_text(file_path: Path):

    reader = PdfReader(str(file_path))

    text_content = ""

    for page in reader.pages:

        page_text = page.extract_text()

        if page_text:
            text_content += page_text + "\n"

    return text_content.strip()


def extract_docx_text(file_path: Path):

    document = Document(str(file_path))

    paragraphs = []

    for paragraph in document.paragraphs:

        if paragraph.text.strip():
            paragraphs.append(
                paragraph.text.strip()
            )

    return "\n".join(paragraphs)


# ============================================================
# OLLAMA AI
# ============================================================

def analyze_with_ollama(cv_text: str):

    prompt = f"""
You are CareerAI, an AI career advisor focused on the Pakistani job market.

Analyze the CV below.

Return ONLY valid JSON.
Do not use markdown.
Do not put the JSON inside ```.

The JSON must have exactly these fields:

{{
  "candidate_summary": "short professional summary",
  "skills": ["skill 1", "skill 2"],
  "experience_summary": "summary of experience",
  "education": ["education item 1"],
  "strengths": ["strength 1", "strength 2"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "recommended_job_roles": ["job role 1", "job role 2", "job role 3"],
  "recommended_industries": ["industry 1", "industry 2"],
  "skill_gaps": ["skill gap 1", "skill gap 2"],
  "career_advice": ["advice 1", "advice 2", "advice 3"]
}}

Important:
- Do not invent qualifications or experience.
- If something is not present in the CV, say so.
- Recommend realistic jobs based on the candidate's actual profile.
- Consider jobs commonly available in Pakistan.
- Keep the response concise.

CV:
----------------
{cv_text}
----------------
"""

    try:

        response = requests.post(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.2
                }
            },
            timeout=180
        )

    except requests.exceptions.ConnectionError:

        raise HTTPException(
            status_code=503,
            detail=(
                "Ollama is not running. "
                "Start Ollama and try again."
            )
        )

    except requests.exceptions.Timeout:

        raise HTTPException(
            status_code=504,
            detail="Ollama took too long to respond."
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Ollama connection error: {str(e)}"
        )

    if response.status_code != 200:

        raise HTTPException(
            status_code=500,
            detail=(
                f"Ollama returned HTTP "
                f"{response.status_code}: "
                f"{response.text[:500]}"
            )
        )

    try:

        result = response.json()

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Invalid response received from Ollama."
        )

    ai_response = result.get("response", "").strip()

    if not ai_response:

        raise HTTPException(
            status_code=500,
            detail="Ollama returned an empty response."
        )

    # Remove accidental markdown fences
    ai_response = ai_response.replace(
        "```json",
        ""
    ).replace(
        "```",
        ""
    ).strip()

    try:

        analysis = json.loads(ai_response)

    except json.JSONDecodeError:

        # Try to locate JSON inside the response
        start = ai_response.find("{")
        end = ai_response.rfind("}")

        if start != -1 and end != -1:

            try:

                analysis = json.loads(
                    ai_response[start:end + 1]
                )

            except Exception:

                raise HTTPException(
                    status_code=500,
                    detail=(
                        "Ollama returned invalid JSON."
                    )
                )

        else:

            raise HTTPException(
                status_code=500,
                detail=(
                    "Ollama did not return valid JSON."
                )
            )

    return analysis


# ============================================================
# HOME
# ============================================================

@app.get("/")
def home():

    return {
        "message": "CareerAI Backend is running!",
        "status": "success"
    }


# ============================================================
# HEALTH
# ============================================================

@app.get("/health")
def health():

    try:

        with engine.connect() as connection:

            connection.execute(
                __import__("sqlalchemy").text("SELECT 1")
            )

        return {
            "status": "healthy",
            "database": "connected",
            "ollama_model": OLLAMA_MODEL
        }

    except Exception as e:

        return {
            "status": "error",
            "database": "not connected",
            "details": str(e)
        }


# ============================================================
# SIGNUP
# ============================================================

@app.post("/signup")
def signup(user_data: SignupRequest):

    db = SessionLocal()

    try:

        existing_user = db.query(User).filter(
            User.email == user_data.email
        ).first()

        if existing_user:

            raise HTTPException(
                status_code=400,
                detail="Email already registered"
            )

        password_bytes = (
            user_data.password.encode("utf-8")
        )

        if len(password_bytes) < 8:

            raise HTTPException(
                status_code=400,
                detail="Password must be at least 8 bytes"
            )

        if len(password_bytes) > 72:

            raise HTTPException(
                status_code=400,
                detail="Password must not exceed 72 bytes"
            )

        hashed_password = bcrypt.hashpw(
            password_bytes,
            bcrypt.gensalt()
        ).decode("utf-8")

        new_user = User(
            email=user_data.email,
            password_hash=hashed_password,
            full_name=user_data.full_name,
            phone=user_data.phone,
            city=user_data.city,
            education=user_data.education,
            salary_target=user_data.salary_target
        )

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return {
            "message": "Account created successfully",
            "user_id": new_user.id,
            "email": new_user.email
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

        user = db.query(User).filter(
            User.email == user_data.email
        ).first()

        if not user:

            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        password_bytes = (
            user_data.password.encode("utf-8")
        )

        stored_password = (
            user.password_hash.encode("utf-8")
        )

        if not bcrypt.checkpw(
            password_bytes,
            stored_password
        ):

            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        access_token = create_access_token(
            user.id,
            user.email
        )

        return {
            "message": "Login successful",
            "access_token": access_token,
            "token_type": "bearer",
            "user_id": user.id,
            "email": user.email,
            "full_name": user.full_name
        }

    finally:

        db.close()


# ============================================================
# ME
# ============================================================

@app.get("/me")
def get_my_profile(
    user_id: int = Depends(get_current_user)
):

    db = SessionLocal()

    try:

        user = db.query(User).filter(
            User.id == user_id
        ).first()

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found"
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
            "experience": user.experience
        }

    finally:

        db.close()


# ============================================================
# PROFILE UPDATE
# ============================================================

@app.put("/profile")
def update_profile(
    profile_data: ProfileUpdateRequest,
    user_id: int = Depends(get_current_user)
):

    db = SessionLocal()

    try:

        user = db.query(User).filter(
            User.id == user_id
        ).first()

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found"
            )

        if profile_data.full_name is not None:
            user.full_name = profile_data.full_name

        if profile_data.phone is not None:
            user.phone = profile_data.phone

        if profile_data.city is not None:
            user.city = profile_data.city

        if profile_data.education is not None:
            user.education = profile_data.education

        if profile_data.salary_target is not None:
            user.salary_target = (
                profile_data.salary_target
            )

        if profile_data.skills is not None:
            user.skills = profile_data.skills

        if profile_data.experience is not None:
            user.experience = profile_data.experience

        db.commit()
        db.refresh(user)

        return {
            "message": "Profile updated successfully",
            "user_id": user.id,
            "full_name": user.full_name,
            "phone": user.phone,
            "city": user.city,
            "education": user.education,
            "salary_target": user.salary_target,
            "skills": user.skills,
            "experience": user.experience
        }

    finally:

        db.close()


# ============================================================
# UPLOAD CV
# ============================================================

@app.post("/upload-cv")
async def upload_cv(
    file: UploadFile = File(...),
    user_id: int = Depends(get_current_user)
):

    db = SessionLocal()

    try:

        user = db.query(User).filter(
            User.id == user_id
        ).first()

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found"
            )

        if not file.filename:

            raise HTTPException(
                status_code=400,
                detail="No file selected"
            )

        original_filename = file.filename

        extension = Path(
            original_filename
        ).suffix.lower()

        allowed_extensions = [
            ".pdf",
            ".docx"
        ]

        if extension not in allowed_extensions:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Only PDF and DOCX CV files "
                    "are supported"
                )
            )

        file_content = await file.read()

        if not file_content:

            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty"
            )

        max_file_size = 5 * 1024 * 1024

        if len(file_content) > max_file_size:

            raise HTTPException(
                status_code=400,
                detail="CV file must be smaller than 5 MB"
            )

        timestamp = datetime.now().strftime(
            "%Y%m%d%H%M%S"
        )

        safe_filename = (
            f"user_{user_id}_{timestamp}{extension}"
        )

        file_path = UPLOAD_DIR / safe_filename

        with open(file_path, "wb") as buffer:

            buffer.write(file_content)

        try:

            if extension == ".pdf":

                extracted_text = (
                    extract_pdf_text(file_path)
                )

            else:

                extracted_text = (
                    extract_docx_text(file_path)
                )

        except Exception as e:

            if file_path.exists():
                file_path.unlink()

            raise HTTPException(
                status_code=400,
                detail=(
                    f"Could not read CV file: {str(e)}"
                )
            )

        if not extracted_text.strip():

            raise HTTPException(
                status_code=400,
                detail=(
                    "Could not extract text from this CV"
                )
            )

        # Save extracted CV text
        user.experience = extracted_text

        db.commit()

        return {
            "message": "CV uploaded successfully",
            "user_id": user.id,
            "filename": original_filename,
            "saved_filename": safe_filename,
            "file_type": extension.replace(".", ""),
            "text_length": len(extracted_text),
            "text_preview": extracted_text[:1000]
        }

    finally:

        db.close()


# ============================================================
# AI CV ANALYSIS
# ============================================================

@app.post("/analyze-cv")
def analyze_cv(
    user_id: int = Depends(get_current_user)
):

    db = SessionLocal()

    try:

        user = db.query(User).filter(
            User.id == user_id
        ).first()

        if not user:

            raise HTTPException(
                status_code=404,
                detail="User not found"
            )

        cv_text = user.experience

        if not cv_text or not cv_text.strip():

            raise HTTPException(
                status_code=400,
                detail=(
                    "No CV text found. "
                    "Upload a CV first."
                )
            )

        # Prevent extremely large prompts
        cv_text = cv_text[:15000]

        analysis = analyze_with_ollama(
            cv_text
        )

        return {
            "message": "CV analyzed successfully",
            "user_id": user.id,
            "analysis": analysis
        }

    finally:

        db.close()
# ============================================================
# JOBS
# ============================================================

from models import Job


@app.get("/jobs")
def get_jobs(
    city: str | None = None,
    job_type: str | None = None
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

        jobs = query.order_by(
            Job.created_at.desc()
        ).all()

        return {
            "total": len(jobs),
            "jobs": [
                {
                    "id": job.id,
                    "title": job.title,
                    "company": job.company,
                    "city": job.city,
                    "description": job.description,
                    "required_skills": job.required_skills,
                    "education_required": job.education_required,
                    "salary_min": job.salary_min,
                    "salary_max": job.salary_max,
                    "job_type": job.job_type,
                    "created_at": job.created_at
                }
                for job in jobs
            ]
        }

    finally:
        db.close()


@app.get("/jobs/{job_id}")
def get_job(job_id: int):
    db = SessionLocal()

    try:
        job = db.query(Job).filter(
            Job.id == job_id
        ).first()

        if not job:
            raise HTTPException(
                status_code=404,
                detail="Job not found"
            )

        return {
            "id": job.id,
            "title": job.title,
            "company": job.company,
            "city": job.city,
            "description": job.description,
            "required_skills": job.required_skills,
            "education_required": job.education_required,
            "salary_min": job.salary_min,
            "salary_max": job.salary_max,
            "job_type": job.job_type,
            "created_at": job.created_at
        }

    finally:
        db.close()

# ============================================================
# AI JOB MATCHING
# ============================================================

@app.post("/job-matches")
def get_job_matches(
    user_id: int = Depends(get_current_user)
):
    db = SessionLocal()

    try:
        user = db.query(User).filter(
            User.id == user_id
        ).first()

        if not user:
            raise HTTPException(
                status_code=404,
                detail="User not found"
            )

        jobs = db.query(Job).order_by(
            Job.created_at.desc()
        ).all()

        if not jobs:
            return {
                "total": 0,
                "matches": []
            }

        profile_text = f"""
Candidate Profile:

Name: {user.full_name or ""}
City: {user.city or ""}
Education: {user.education or ""}
Salary Target: {user.salary_target or ""}
Skills: {user.skills or ""}
Experience / CV:
{user.experience or ""}
"""

        matches = []

        for job in jobs:

            job_text = f"""
Job Title: {job.title}
Company: {job.company}
City: {job.city or ""}
Description: {job.description or ""}
Required Skills: {job.required_skills or ""}
Education Required: {job.education_required or ""}
Salary: {job.salary_min or 0} - {job.salary_max or 0}
Job Type: {job.job_type or ""}
"""

            prompt = f"""
You are CareerAI, a job matching AI for Pakistan.

Compare the candidate profile with the job.

Return ONLY valid JSON.
Do not use markdown.
Do not use ```.

Return exactly this structure:

{{
  "match_score": 0,
  "matched_skills": [],
  "missing_skills": [],
  "reason": "short explanation"
}}

Rules:

- match_score must be an integer from 0 to 100.
- Consider skills, experience, education, location and job requirements.
- Do not invent candidate skills.
- Only list skills as matched if they are actually present in the candidate profile.
- missing_skills should contain important job skills that are not present.
- Keep reason concise.
- Matric should be considered sufficient when the job requires Matric.
- A candidate can still receive a good score without every skill.
- Prioritize actual skills and experience over education.

CANDIDATE:
----------------
{profile_text}
----------------

JOB:
----------------
{job_text}
----------------
"""

            try:
                response = requests.post(
                    OLLAMA_URL,
                    json={
                        "model": OLLAMA_MODEL,
                        "prompt": prompt,
                        "stream": False,
                        "options": {
                            "temperature": 0.1
                        }
                    },
                    timeout=180
                )

                if response.status_code != 200:
                    continue

                result = response.json()
                ai_response = result.get(
                    "response",
                    ""
                ).strip()

                ai_response = ai_response.replace(
                    "```json",
                    ""
                ).replace(
                    "```",
                    ""
                ).strip()

                try:
                    analysis = json.loads(
                        ai_response
                    )

                except json.JSONDecodeError:
                    start = ai_response.find("{")
                    end = ai_response.rfind("}")

                    if start == -1 or end == -1:
                        continue

                    analysis = json.loads(
                        ai_response[start:end + 1]
                    )

                score = int(
                    analysis.get(
                        "match_score",
                        0
                    )
                )

                score = max(
                    0,
                    min(100, score)
                )

                matches.append({
                    "job_id": job.id,
                    "title": job.title,
                    "company": job.company,
                    "city": job.city,
                    "salary_min": job.salary_min,
                    "salary_max": job.salary_max,
                    "job_type": job.job_type,
                    "match_score": score,
                    "matched_skills": analysis.get(
                        "matched_skills",
                        []
                    ),
                    "missing_skills": analysis.get(
                        "missing_skills",
                        []
                    ),
                    "reason": analysis.get(
                        "reason",
                        ""
                    )
                })

            except requests.exceptions.Timeout:
                continue

            except requests.exceptions.ConnectionError:
                raise HTTPException(
                    status_code=503,
                    detail=(
                        "Ollama is not running. "
                        "Start Ollama and try again."
                    )
                )

            except Exception:
                continue

        matches.sort(
            key=lambda x: x["match_score"],
            reverse=True
        )

        return {
            "total": len(matches),
            "matches": matches
        }

    finally:
        db.close()
