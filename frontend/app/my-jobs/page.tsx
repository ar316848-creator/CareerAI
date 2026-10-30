"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/api";

type PostedJob = {
  id: number;
  title: string;
  company: string;
  city: string | null;
  job_type: string | null;
  created_at: string;
  applicant_count: number;
};

export default function MyJobsPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [jobs, setJobs] = useState<PostedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
    loadJobs(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  function loadJobs(token: string) {
    setLoading(true);
    setError("");

    fetch(`${API_URL}/my-jobs`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Failed to load your jobs");
        }
        return response.json();
      })
      .then((data) => {
        setJobs(data.jobs || []);
      })
      .catch(() => {
        setError("Could not load your posted jobs.");
      })
      .finally(() => {
        setLoading(false);
      });
  }

  async function handleDelete(jobId: number, title: string) {
    const confirmed = window.confirm(
      `Delete "${title}"? This also removes its saved/applied records. This cannot be undone.`
    );

    if (!confirmed) return;

    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setDeletingId(jobId);

    try {
      const response = await fetch(`${API_URL}/jobs/${jobId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Delete failed");
      }

      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    } catch (err) {
      console.error(err);
      alert("Could not delete this job.");
    } finally {
      setDeletingId(null);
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
          onClick={() => router.push("/dashboard")}
          className="text-sm text-slate-500 hover:text-slate-900"
        >
          ← Back to dashboard
        </button>

        <div className="mt-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">
            My Posted Jobs
          </h1>
          <button
            onClick={() => router.push("/add-job")}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            + Add a Job
          </button>
        </div>

        <p className="mt-2 text-slate-600">
          Jobs you&apos;ve posted, and how many people applied.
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
            You haven&apos;t posted any jobs yet.
          </div>
        )}

        {!loading && !error && jobs.length > 0 && (
          <div className="mt-8 space-y-4">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <h3 className="text-lg font-bold">
                    {job.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {job.company} · {job.city || "Pakistan"} ·{" "}
                    {job.job_type || "Job"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    {job.applicant_count} applicant
                    {job.applicant_count === 1 ? "" : "s"}
                  </span>
                  <button
                    onClick={() =>
                      router.push(`/my-jobs/${job.id}/applicants`)
                    }
                    className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Applicants
                  </button>
                  <button
                    onClick={() =>
                      router.push(`/my-jobs/${job.id}/edit`)
                    }
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(job.id, job.title)}
                    disabled={deletingId === job.id}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    {deletingId === job.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
