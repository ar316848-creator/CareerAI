"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/api";

type ApplicationItem = {
  application_id: number;
  job_id: number;
  job_title: string | null;
  company: string | null;
  city: string | null;
  job_type: string | null;
  status: string;
  cover_letter: string | null;
  created_at: string;
};

export default function ApplicationsPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [applications, setApplications] = useState<ApplicationItem[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
    loadApplications(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  function loadApplications(token: string) {
    setLoading(true);
    setError("");

    fetch(`${API_URL}/applications`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Failed to load applications");
        }
        return response.json();
      })
      .then((data) => {
        setApplications(data.applications || []);
      })
      .catch(() => {
        setError("Could not load your applications.");
      })
      .finally(() => {
        setLoading(false);
      });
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
          My Applications
        </h1>

        <p className="mt-2 text-slate-600">
          Jobs you&apos;ve applied to and their status.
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

        {!loading && !error && applications.length === 0 && (
          <div className="mt-10 rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            You haven&apos;t applied to any jobs yet.
          </div>
        )}

        {!loading && !error && applications.length > 0 && (
          <div className="mt-8 space-y-4">
            {applications.map((app) => (
              <div
                key={app.application_id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 p-5"
              >
                <div>
                  <h3 className="text-lg font-bold">
                    {app.job_title || "Job no longer available"}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {app.company}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span>📍 {app.city || "Pakistan"}</span>
                    <span>💼 {app.job_type || "Job"}</span>
                    <span>
                      Applied {formatDate(app.created_at)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold tracking-wide ${
                      app.status === "Shortlisted"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : app.status === "Hired"
                        ? "bg-amber-100 text-amber-900 border border-amber-400"
                        : app.status === "Rejected"
                        ? "bg-red-50 text-red-700 border border-red-200"
                        : app.status === "Reviewed"
                        ? "bg-sky-50 text-sky-800 border border-sky-200"
                        : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    {app.status === "Shortlisted"
                      ? "Shortlisted ⭐"
                      : app.status === "Hired"
                      ? "Hired 🎉"
                      : app.status === "Rejected"
                      ? "Rejected"
                      : app.status || "Applied"}
                  </span>
                  <button
                    onClick={() => router.push(`/jobs/${app.job_id}`)}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    View Job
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
