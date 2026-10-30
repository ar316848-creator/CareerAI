$content = @'
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "http://127.0.0.1:8000";

type SavedJob = {
  saved_id: number;
  job_id: number;
  title: string;
  company: string;
  city: string | null;
  job_type: string | null;
  salary_min: number | null;
  salary_max: number | null;
  saved_at: string;
};

export default function SavedJobsPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
    loadSavedJobs(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  function loadSavedJobs(token: string) {
    setLoading(true);
    setError("");

    fetch(`${API_URL}/saved-jobs`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Failed to load saved jobs");
        }
        return response.json();
      })
      .then((data) => {
        setJobs(data.saved_jobs || []);
      })
      .catch(() => {
        setError("Could not load your saved jobs.");
      })
      .finally(() => {
        setLoading(false);
      });
  }

  async function removeSavedJob(jobId: number) {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      await fetch(`${API_URL}/jobs/${jobId}/save`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setJobs((prev) => prev.filter((j) => j.job_id !== jobId));
    } catch (err) {
      console.error(err);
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
      <div className="mx-auto max-w-3xl px-6 py-16">

        <button
          onClick={() => router.push("/")}
          className="text-sm text-slate-500 hover:text-slate-900"
        >
          ← Back home
        </button>

        <h1 className="mt-6 text-3xl font-bold tracking-tight">
          Saved Jobs
        </h1>

        <p className="mt-2 text-slate-600">
          Jobs you&apos;ve saved to look at later.
        </p>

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

        {!loading && !error && jobs.length === 0 && (
          <div className="mt-10 rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            You haven&apos;t saved any jobs yet.
          </div>
        )}

        {!loading && !error && jobs.length > 0 && (
          <div className="mt-8 space-y-4">
            {jobs.map((job) => {
              const salary =
                job.salary_min !== null && job.salary_max !== null
                  ? `Rs. ${job.salary_min.toLocaleString()} – ${job.salary_max.toLocaleString()}`
                  : "Salary not specified";

              return (
                <div
                  key={job.saved_id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 p-5"
                >
                  <div>
                    <h3 className="text-lg font-bold">
                      {job.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {job.company}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span>📍 {job.city || "Pakistan"}</span>
                      <span>💰 {salary}</span>
                      <span>💼 {job.job_type || "Job"}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2">
                    <button
                      onClick={() => router.push(`/jobs/${job.job_id}`)}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      View
                    </button>
                    <button
                      onClick={() => removeSavedJob(job.job_id)}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
'@
Set-Content -Path page.tsx -Value $content -Encoding utf8
Write-Host 'DONE WRITING SAVED JOBS PAGE.TSX'
