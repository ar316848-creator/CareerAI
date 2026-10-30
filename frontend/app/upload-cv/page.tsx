"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/api";

type Analysis = {
  cv_score?: number;
  candidate_summary?: string;
  skills?: string[];
  experience_summary?: string;
  education?: string[];
  strengths?: string[];
  weaknesses?: string[];
  recommended_job_roles?: string[];
  recommended_industries?: string[];
  skill_gaps?: string[];
  career_advice?: string[];
};

export default function UploadCvPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [analyzeError, setAnalyzeError] = useState("");

  const [experienceYears, setExperienceYears] = useState("");
  const [savingYears, setSavingYears] = useState(false);
  const [yearsMessage, setYearsMessage] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
  }, [router]);

  function getToken() {
    return localStorage.getItem("careerai_token");
  }

  async function handleUpload() {
    if (!file) {
      setUploadError("Choose a PDF or DOCX file first.");
      return;
    }

    const token = getToken();

    if (!token) {
      router.push("/login");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadMessage("");
    setAnalysis(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_URL}/upload-cv`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Upload failed");
      }

      const data = await response.json();

      setUploadMessage(
        `Uploaded "${data.filename}" — ${data.text_length} characters read.`
      );
    } catch (err) {
      console.error(err);
      setUploadError(
        "Could not upload your CV. Make sure it's a PDF or DOCX file."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleAnalyze() {
    const token = getToken();

    if (!token) {
      router.push("/login");
      return;
    }

    setAnalyzing(true);
    setAnalyzeError("");

    try {
      const response = await fetch(`${API_URL}/analyze-cv`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const text = await response.text();

        let detail =
          "Could not analyze your CV. Make sure you've uploaded one, and that Ollama is running.";

        try {
          const parsed = JSON.parse(text);
          if (parsed?.detail) detail = parsed.detail;
        } catch {
          // keep default
        }

        setAnalyzeError(detail);
        return;
      }

      const data = await response.json();

      setAnalysis(data.analysis || null);
    } catch (err) {
      console.error(err);
      setAnalyzeError(
        "Could not analyze your CV. Make sure you've uploaded one, and that Ollama is running."
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveYears() {
    const token = getToken();

    if (!token) {
      router.push("/login");
      return;
    }

    const years = Number(experienceYears);

    if (Number.isNaN(years) || years < 0) {
      setYearsMessage("Enter a valid number of years.");
      return;
    }

    setSavingYears(true);
    setYearsMessage("");

    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ experience_years: years }),
      });

      if (!response.ok) {
        throw new Error("Save failed");
      }

      setYearsMessage("Saved.");
    } catch (err) {
      console.error(err);
      setYearsMessage("Could not save. Try again.");
    } finally {
      setSavingYears(false);
    }
  }

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-white">
        <div className="mx-auto max-w-2xl px-6 py-24 text-center text-slate-500">
          Loading...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-2xl px-6 py-16">

        <button
          onClick={() => router.push("/")}
          className="text-sm text-slate-500 hover:text-slate-900"
        >
          ← Back home
        </button>

        <h1 className="mt-6 text-3xl font-bold tracking-tight">
          Your CV
        </h1>

        <p className="mt-2 text-slate-600">
          Upload your CV, then let CareerAI's AI read it and pull out
          your skills automatically.
        </p>

        {/* UPLOAD CARD */}
        <div className="mt-8 rounded-2xl border border-slate-200 p-6">

          <h2 className="text-lg font-semibold">
            1. Upload your CV
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            PDF or DOCX, up to 5 MB.
          </p>

          <input
            type="file"
            accept=".pdf,.docx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-4 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200"
          />

          <button
            onClick={handleUpload}
            disabled={uploading}
            className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {uploading ? "Uploading..." : "Upload CV"}
          </button>

          {uploadMessage && (
            <p className="mt-3 text-sm text-green-700">
              {uploadMessage}
            </p>
          )}

          {uploadError && (
            <p className="mt-3 text-sm text-red-600">
              {uploadError}
            </p>
          )}
        </div>

        {/* ANALYZE CARD */}
        <div className="mt-6 rounded-2xl border border-slate-200 p-6">

          <h2 className="text-lg font-semibold">
            2. Let AI read your CV
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            This pulls out your skills and saves them to your profile,
            so job matching can use them.
          </p>

          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {analyzing ? "Analyzing... (can take a minute)" : "Analyze CV"}
          </button>

          {analyzeError && (
            <p className="mt-3 text-sm text-red-600">
              {analyzeError}
            </p>
          )}

          {analysis && (
            <div className="mt-6 space-y-4 text-sm">

              {typeof analysis.cv_score === "number" && (
                <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-4">
                  <div className="text-3xl font-bold text-amber-700">
                    {analysis.cv_score}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">
                      CV Score out of 100
                    </p>
                    <p className="text-xs text-slate-500">
                      Based on clarity, skills, and structure
                    </p>
                  </div>
                </div>
              )}

              {analysis.candidate_summary && (
                <p className="text-slate-700">
                  {analysis.candidate_summary}
                </p>
              )}

              {analysis.skills && analysis.skills.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-900">
                    Skills found
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {analysis.skills.map((skill, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {analysis.skill_gaps && analysis.skill_gaps.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-900">
                    Suggested skill gaps
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {analysis.skill_gaps.map((skill, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {analysis.recommended_job_roles &&
                analysis.recommended_job_roles.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-900">
                      Recommended roles
                    </p>
                    <p className="mt-1 text-slate-600">
                      {analysis.recommended_job_roles.join(", ")}
                    </p>
                  </div>
                )}
            </div>
          )}
        </div>

        {/* EXPERIENCE YEARS CARD */}
        <div className="mt-6 rounded-2xl border border-slate-200 p-6">

          <h2 className="text-lg font-semibold">
            3. Years of experience
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Used to check whether you meet a job's experience
            requirement.
          </p>

          <div className="mt-4 flex items-center gap-3">
            <input
              type="number"
              min={0}
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              placeholder="e.g. 2"
              className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <button
              onClick={handleSaveYears}
              disabled={savingYears}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
            >
              {savingYears ? "Saving..." : "Save"}
            </button>
          </div>

          {yearsMessage && (
            <p className="mt-3 text-sm text-slate-600">
              {yearsMessage}
            </p>
          )}
        </div>

      </div>
    </main>
  );
}
