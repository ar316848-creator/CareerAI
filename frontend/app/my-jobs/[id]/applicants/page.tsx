"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_URL = "/api";

type Applicant = {
  application_id: number;
  full_name: string;
  email: string;
  city: string | null;
  education: string | null;
  skills: string | null;
  experience_years: number | null;
  status: string;
  applied_at: string;
  match_score?: number;
  match_level?: string;
  matched_skills?: string[];
  missing_skills?: string[];
};

export default function JobApplicantsPage() {
  const params = useParams();
  const router = useRouter();

  const jobId = params.id;

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [jobTitle, setJobTitle] = useState("");
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
    loadApplicants(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, jobId]);

  function loadApplicants(token: string) {
    setLoading(true);
    setError("");

    fetch(`${API_URL}/jobs/${jobId}/applicants`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          const text = await response.text();
          throw new Error(text || "Failed to load applicants");
        }
        return response.json();
      })
      .then((data) => {
        setJobTitle(data.job_title || "");
        setApplicants(data.applicants || []);
      })
      .catch(() => {
        setError(
          "Could not load applicants. This job may not belong to you."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }

  async function updateStatus(applicationId: number, newStatus: string) {
    const token = localStorage.getItem("careerai_token");
    if (!token) return;

    try {
      const res = await fetch(`${API_URL}/applications/${applicationId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setApplicants((prev) =>
          prev.map((app) =>
            app.application_id === applicationId
              ? { ...app, status: newStatus }
              : app
          )
        );
      }
    } catch (e) {
      console.error(e);
    }
  }

  function formatDate(dateStr: string) {
    try {
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return dateStr;
    }
  }

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-white">
        <div className="mx-auto max-w-3xl px-6 py-24 text-center text-slate-500">
          Loading...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-3xl px-6 py-16">

        <button
          onClick={() => router.push("/my-jobs")}
          className="text-sm text-slate-500 hover:text-slate-900"
        >
          ← Back to my jobs
        </button>

        <h1 className="mt-6 text-3xl font-bold tracking-tight">
          Applicants{jobTitle ? ` — ${jobTitle}` : ""}
        </h1>

        {loading && (
          <div className="mt-10 rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            Loading...
          </div>
        )}

        {error && (
          <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && applicants.length === 0 && (
          <div className="mt-10 rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            No one has applied to this job yet.
          </div>
        )}

        {!loading && !error && applicants.length > 0 && (
          <div className="mt-8 space-y-4">
            {applicants.map((applicant) => (
              <div
                key={applicant.application_id}
                className="rounded-2xl border border-slate-200 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold">
                      {applicant.full_name}
                    </h3>
                    <p className="text-sm text-slate-500">
                      {applicant.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={applicant.status}
                      onChange={(e) => updateStatus(applicant.application_id, e.target.value)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold outline-none cursor-pointer transition ${
                        applicant.status === "Shortlisted"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : applicant.status === "Hired"
                          ? "border-amber-400 bg-amber-100 text-amber-900"
                          : applicant.status === "Rejected"
                          ? "border-red-300 bg-red-50 text-red-700"
                          : applicant.status === "Reviewed"
                          ? "border-sky-300 bg-sky-50 text-sky-800"
                          : "border-slate-300 bg-slate-50 text-slate-700"
                      }`}
                    >
                      <option value="Applied">Applied</option>
                      <option value="Reviewed">Reviewed</option>
                      <option value="Shortlisted">Shortlisted ⭐</option>
                      <option value="Hired">Hired 🎉</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                {applicant.match_score !== undefined && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        applicant.match_score >= 70
                          ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
                          : applicant.match_score >= 45
                          ? "border border-amber-300 bg-amber-50 text-amber-800"
                          : "border border-slate-300 bg-slate-100 text-slate-700"
                      }`}
                    >
                      🎯 {applicant.match_score}% Match • {applicant.match_level || "Fit"}
                    </span>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-slate-500">City</p>
                    <p className="font-medium">
                      {applicant.city || "Not set"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Education</p>
                    <p className="font-medium">
                      {applicant.education || "Not set"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Experience</p>
                    <p className="font-medium">
                      {applicant.experience_years !== null
                        ? `${applicant.experience_years} year(s)`
                        : "Not set"}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <p className="text-slate-500">Skills</p>
                    <p className="font-medium">
                      {applicant.skills || "Not set"}
                    </p>
                  </div>
                </div>

                {applicant.matched_skills && applicant.matched_skills.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Matched Skills:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {applicant.matched_skills.map((s, idx) => (
                        <span
                          key={idx}
                          className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                        >
                          ✓ {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {applicant.missing_skills && applicant.missing_skills.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Skills to build:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {applicant.missing_skills.map((s, idx) => (
                        <span
                          key={idx}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-600"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs text-slate-400">
                  Applied {formatDate(applicant.applied_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
