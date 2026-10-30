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
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    {applicant.status}
                  </span>
                </div>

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
