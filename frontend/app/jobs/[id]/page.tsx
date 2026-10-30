"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_URL = "/api";

type Job = {
  id: number;
  title: string;
  company: string;
  city?: string;
  location?: string;
  job_type: string;
  salary?: string;
  salary_min?: number;
  salary_max?: number;
  description: string;
  required_skills: string;
  education_required?: string;
  education_requirement?: string;
};

type MatchResult = {
  match_percentage?: number | string;
  percentage?: number | string;
  match_score?: number | string;
  match_level?: string;
  reason?: string;
  matched_skills?: string[];
  missing_skills?: string[];
  skills_to_improve?: string[];
};

type InterviewPrep = {
  likely_questions?: string[];
  tips?: string[];
};

type CvTips = {
  suggestions?: string[];
};

export default function JobDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id;

  const [job, setJob] = useState<Job | null>(null);
  const [match, setMatch] = useState<MatchResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const [isSaved, setIsSaved] = useState(false);
  const [savingJob, setSavingJob] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");

  const [prep, setPrep] = useState<InterviewPrep | null>(null);
  const [loadingPrep, setLoadingPrep] = useState(false);
  const [prepError, setPrepError] = useState("");

  const [cvTips, setCvTips] = useState<CvTips | null>(null);
  const [loadingCvTips, setLoadingCvTips] = useState(false);
  const [cvTipsError, setCvTipsError] = useState("");

  useEffect(() => {
    if (!jobId) return;

    async function loadJob() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/jobs/${jobId}`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load job");
        }

        const data = await response.json();
        setJob(data);
      } catch (err) {
        console.error(err);
        setError("Unable to load this job.");
      } finally {
        setLoading(false);
      }
    }

    loadJob();
  }, [jobId]);

  function extractDetail(text: string, fallback: string) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.detail) return parsed.detail;
    } catch {
      // ignore
    }
    return fallback;
  }

  async function checkJobMatch() {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setChecking(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/jobs/${jobId}/match`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(extractDetail(text, "Match request failed"));
      }

      const data = await response.json();
      setMatch(data);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Could not calculate your job match."
      );
    } finally {
      setChecking(false);
    }
  }

  async function toggleSaveJob() {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setSavingJob(true);
    setSaveMessage("");

    try {
      const method = isSaved ? "DELETE" : "POST";
      const response = await fetch(`${API_URL}/jobs/${jobId}/save`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const text = await response.text();
        setSaveMessage(
          extractDetail(text, "Could not update saved status.")
        );
        return;
      }

      setIsSaved(!isSaved);
      setSaveMessage(isSaved ? "Removed from saved jobs." : "Job saved!");
    } catch (err) {
      console.error(err);
      setSaveMessage("Could not update saved status.");
    } finally {
      setSavingJob(false);
    }
  }

  async function handleApply() {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    const confirmed = window.confirm(
      "Apply to this job now? CareerAI will not apply automatically without your confirmation."
    );
    if (!confirmed) return;

    setApplying(true);
    setApplyMessage("");

    try {
      const response = await fetch(`${API_URL}/jobs/${jobId}/apply`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cover_letter: null }),
      });

      if (!response.ok) {
        const text = await response.text();
        const detail = extractDetail(
          text,
          "Could not submit your application."
        );
        if (detail.includes("already applied")) setHasApplied(true);
        setApplyMessage(detail);
        return;
      }

      setHasApplied(true);
      setApplyMessage("Application submitted!");
    } catch (err) {
      console.error(err);
      setApplyMessage("Could not submit your application.");
    } finally {
      setApplying(false);
    }
  }

  async function handleInterviewPrep() {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setLoadingPrep(true);
    setPrepError("");
    setPrep(null);

    try {
      const response = await fetch(
        `${API_URL}/jobs/${jobId}/interview-prep`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) {
        const text = await response.text();
        throw new Error(
          extractDetail(text, "Could not prepare interview questions.")
        );
      }

      const data = await response.json();
      setPrep(data);
    } catch (err) {
      setPrepError(
        err instanceof Error
          ? err.message
          : "Could not prepare interview questions."
      );
    } finally {
      setLoadingPrep(false);
    }
  }

  async function handleCvTips() {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setLoadingCvTips(true);
    setCvTipsError("");
    setCvTips(null);

    try {
      const response = await fetch(
        `${API_URL}/jobs/${jobId}/cv-improvement`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) {
        const text = await response.text();
        throw new Error(
          extractDetail(text, "Could not generate CV suggestions.")
        );
      }

      const data = await response.json();
      setCvTips(data);
    } catch (err) {
      setCvTipsError(
        err instanceof Error
          ? err.message
          : "Could not generate CV suggestions."
      );
    } finally {
      setLoadingCvTips(false);
    }
  }

  function getSkills(skills: string | undefined) {
    if (!skills) return [];
    try {
      if (skills.trim().startsWith("[")) {
        const parsed = JSON.parse(skills);
        if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      }
    } catch {
      // fall through
    }
    return skills.split(",").map((s) => s.trim()).filter(Boolean);
  }

  function getMatchPercentage() {
    if (!match) return 0;
    const value =
      match.match_percentage ?? match.percentage ?? match.match_score ?? 0;
    const number = Number(value);
    return Number.isNaN(number) ? 0 : Math.round(number);
  }

  function encouragement(pct: number) {
    if (pct >= 80)
      return "You're a strong fit for this role — your skills line up well.";
    if (pct >= 65)
      return "You're a good fit here, with just a few gaps worth closing.";
    if (pct >= 50)
      return "You have a real shot at this — a bit of prep will help.";
    if (pct >= 35)
      return "This is a stretch, but not out of reach with some upskilling.";
    return "This role needs different skills than you have today — that's useful to know.";
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-white">
        <div className="mx-auto max-w-3xl px-6 py-24 text-center text-slate-500">
          Loading job...
        </div>
      </main>
    );
  }

  if (error && !job) {
    return (
      <main className="min-h-screen bg-white text-slate-900">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <button
            onClick={() => router.back()}
            className="text-sm text-slate-500 hover:text-slate-900"
          >
            ← Back to Jobs
          </button>
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
            {error}
          </div>
        </div>
      </main>
    );
  }

  if (!job) {
    return (
      <main className="min-h-screen bg-white text-slate-900">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
            Job not found
          </div>
        </div>
      </main>
    );
  }

  const requiredSkills = getSkills(job.required_skills);
  const matchPercentage = getMatchPercentage();
  const matchLevel = match?.match_level || "";
  const ringColor =
    matchPercentage >= 65
      ? "#16a34a"
      : matchPercentage >= 35
      ? "#d97706"
      : "#94a3b8";

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-3xl px-6 py-12">

        <button
          onClick={() => router.back()}
          className="text-sm text-slate-500 hover:text-slate-900"
        >
          ← Back to Jobs
        </button>

        {/* JOB CARD */}
        <div className="mt-6 rounded-2xl border border-slate-200 p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-slate-900 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                {job.job_type}
              </span>
              <h1 className="mt-3 text-3xl font-bold tracking-tight">
                {job.title}
              </h1>
              <p className="mt-1 text-lg text-slate-500">{job.company}</p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={toggleSaveJob}
                disabled={savingJob}
                className={
                  isSaved
                    ? "rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                    : "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
                }
              >
                {isSaved ? "★ Saved" : "☆ Save Job"}
              </button>
              <button
                onClick={handleApply}
                disabled={applying || hasApplied}
                className={
                  hasApplied
                    ? "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                    : "rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-60"
                }
              >
                {hasApplied ? "✓ Applied" : applying ? "Applying..." : "Apply Now"}
              </button>
            </div>
          </div>

          {(saveMessage || applyMessage) && (
            <p className="mt-3 text-sm text-slate-500">
              {saveMessage} {applyMessage}
            </p>
          )}

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">
                Location
              </p>
              <p className="mt-1 text-sm font-medium">
                📍 {job.city || job.location || "Not specified"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">
                Job Type
              </p>
              <p className="mt-1 text-sm font-medium">
                💼 {job.job_type || "Not specified"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">
                Salary
              </p>
              <p className="mt-1 text-sm font-medium">
                💰 {(job.salary_min && job.salary_max) ? ("Rs. " + Number(job.salary_min).toLocaleString() + " – " + Number(job.salary_max).toLocaleString()) : job.salary_min ? ("Rs. " + Number(job.salary_min).toLocaleString() + "+") : job.salary_max ? ("Up to Rs. " + Number(job.salary_max).toLocaleString()) : (job.salary || "Not specified")}
              </p>
            </div>
          </div>

          <h2 className="mt-8 text-xl font-bold">Job Description</h2>
          <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-700">
            {job.description || "No description provided."}
          </p>

          <h2 className="mt-8 text-xl font-bold">Required Skills</h2>
          {requiredSkills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {requiredSkills.map((skill, i) => (
                <span
                  key={i}
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-slate-500">No specific skills listed.</p>
          )}

          <h2 className="mt-8 text-xl font-bold">Education Requirement</h2>
          <p className="mt-2 rounded-lg bg-slate-50 px-4 py-3 font-medium">
            {job.education_required || job.education_requirement || "Not specified"}
          </p>
        </div>

        {/* MATCH CARD */}
        <div className="mt-6 rounded-2xl border border-slate-200 p-7">
          <p className="text-sm font-semibold text-amber-700">
            CAREERAI JOB MATCHING
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">
            See how well this job fits you.
          </h2>
          <p className="mt-2 text-slate-600">
            We compare this job with your profile, skills and CV.
          </p>

          <button
            onClick={checkJobMatch}
            disabled={checking}
            className="mt-5 w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {checking ? "Checking Your Match..." : "Check My Job Match"}
          </button>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {match && (
            <div className="mt-8 border-t border-slate-100 pt-8">
              <div className="flex items-center gap-5">
                <div
                  className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-white"
                  style={{ backgroundColor: ringColor }}
                >
                  {matchPercentage}%
                </div>
                <div>
                  <p className="text-lg font-bold">
                    {matchLevel || "Your Match"}
                  </p>
                  <p className="mt-1 text-slate-600">
                    {encouragement(matchPercentage)}
                  </p>
                </div>
              </div>

              {match.reason && (
                <p className="mt-5 text-sm leading-relaxed text-slate-600">
                  {match.reason}
                </p>
              )}

              {match.matched_skills && match.matched_skills.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-bold text-emerald-700">
                    ✓ You already have
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {match.matched_skills.map((s, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(match.missing_skills || match.skills_to_improve) && (match.missing_skills || match.skills_to_improve)!.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-sm font-bold text-amber-700">
                    Worth building
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(match.missing_skills || match.skills_to_improve)!.map((s, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* INTERVIEW PREP */}
        <div className="mt-6 rounded-2xl border border-slate-200 p-7">
          <p className="text-sm font-semibold text-amber-700">
            AI INTERVIEW PREP
          </p>
          <h2 className="mt-1 text-xl font-bold">
            Walk in ready, not nervous.
          </h2>
          <p className="mt-2 text-slate-600">
            Get likely questions for this specific role, tailored to your
            background.
          </p>

          <button
            onClick={handleInterviewPrep}
            disabled={loadingPrep}
            className="mt-5 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loadingPrep
              ? "Preparing... (can take a minute)"
              : "Prepare Me For This Interview"}
          </button>

          {prepError && (
            <p className="mt-3 text-sm text-red-600">{prepError}</p>
          )}

          {prep && (
            <div className="mt-6 space-y-5">
              {prep.likely_questions && prep.likely_questions.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Likely questions
                  </h3>
                  <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-700">
                    {prep.likely_questions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ol>
                </div>
              )}

              {prep.tips && prep.tips.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Tips</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                    {prep.tips.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* CV IMPROVEMENT */}
        <div className="mt-6 rounded-2xl border border-slate-200 p-7">
          <p className="text-sm font-semibold text-amber-700">
            AI CV BOOST
          </p>
          <h2 className="mt-1 text-xl font-bold">
            Make your CV work harder for this job.
          </h2>
          <p className="mt-2 text-slate-600">
            Specific edits to strengthen your CV for this exact role.
          </p>

          <button
            onClick={handleCvTips}
            disabled={loadingCvTips}
            className="mt-5 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loadingCvTips
              ? "Reviewing your CV..."
              : "Improve My CV For This Job"}
          </button>

          {cvTipsError && (
            <p className="mt-3 text-sm text-red-600">{cvTipsError}</p>
          )}

          {cvTips?.suggestions && cvTips.suggestions.length > 0 && (
            <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-slate-700">
              {cvTips.suggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
