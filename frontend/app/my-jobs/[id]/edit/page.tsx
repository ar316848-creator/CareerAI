"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_URL = "/api";

export default function EditJobPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id;

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loadingJob, setLoadingJob] = useState(true);

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [city, setCity] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [description, setDescription] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [educationRequired, setEducationRequired] = useState("");
  const [minExperienceYears, setMinExperienceYears] = useState("0");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);

    if (!jobId) return;

    fetch(`${API_URL}/jobs/${jobId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load job");
        return res.json();
      })
      .then((job) => {
        setTitle(job.title || "");
        setCompany(job.company || "");
        setCity(job.city || "");
        setJobType(job.job_type || "Full-time");
        setDescription(job.description || "");
        setRequiredSkills(job.required_skills || "");
        setEducationRequired(job.education_required || "");
        setMinExperienceYears(
          job.min_experience_years !== null &&
            job.min_experience_years !== undefined
            ? String(job.min_experience_years)
            : "0"
        );
        setSalaryMin(
          job.salary_min !== null && job.salary_min !== undefined
            ? String(job.salary_min)
            : ""
        );
        setSalaryMax(
          job.salary_max !== null && job.salary_max !== undefined
            ? String(job.salary_max)
            : ""
        );
      })
      .catch(() => {
        setError("Could not load this job.");
      })
      .finally(() => {
        setLoadingJob(false);
      });
  }, [router, jobId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!title.trim() || !company.trim()) {
      setError("Job title and company are required.");
      return;
    }

    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setSubmitting(true);
    setError("");
    setSaved(false);

    try {
      const response = await fetch(`${API_URL}/jobs/${jobId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          company: company.trim(),
          city: city.trim() || null,
          job_type: jobType || null,
          description: description.trim() || null,
          required_skills: requiredSkills.trim() || null,
          education_required: educationRequired.trim() || null,
          min_experience_years: minExperienceYears
            ? Number(minExperienceYears)
            : null,
          salary_min: salaryMin ? Number(salaryMin) : null,
          salary_max: salaryMax ? Number(salaryMax) : null,
        }),
      });

      if (!response.ok) {
        const text = await response.text();

        let detail = "Failed to update job";

        try {
          const parsed = JSON.parse(text);
          if (parsed?.detail) detail = parsed.detail;
        } catch {
          // keep default
        }

        setError(detail);
        return;
      }

      setSaved(true);
    } catch (err) {
      console.error(err);
      setError("Could not update this job. Check the backend is running.");
    } finally {
      setSubmitting(false);
    }
  }

  if (checkingAuth || loadingJob) {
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
          onClick={() => router.push("/my-jobs")}
          className="text-sm text-slate-500 hover:text-slate-900"
        >
          ← Back to my jobs
        </button>

        <h1 className="mt-6 text-3xl font-bold tracking-tight">
          Edit Job
        </h1>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-2xl border border-slate-200 p-6"
        >

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Job Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Company *
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Job Type
              </label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
                <option>Remote</option>
                <option>Internship</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Required Skills
            </label>
            <input
              type="text"
              value={requiredSkills}
              onChange={(e) => setRequiredSkills(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Education Required
              </label>
              <input
                type="text"
                value={educationRequired}
                onChange={(e) =>
                  setEducationRequired(e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Min. Experience (years)
              </label>
              <input
                type="number"
                min={0}
                value={minExperienceYears}
                onChange={(e) =>
                  setMinExperienceYears(e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Salary Min (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Salary Max (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? "Saving..." : "Save Changes"}
          </button>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          {saved && (
            <p className="text-sm text-green-700">
              Changes saved!{" "}
              <button
                type="button"
                onClick={() => router.push("/my-jobs")}
                className="underline"
              >
                Back to my jobs
              </button>
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
