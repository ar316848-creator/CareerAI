"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/api";

export default function AddJobPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);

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
  const [successJobId, setSuccessJobId] = useState<number | null>(
    null
  );

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
  }, [router]);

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
    setSuccessJobId(null);

    try {
      const response = await fetch(`${API_URL}/jobs`, {
        method: "POST",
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

        let detail = "Failed to create job";

        try {
          const parsed = JSON.parse(text);
          if (parsed?.detail) {
            detail = parsed.detail;
          }
        } catch {
          // response wasn't JSON, keep default message
        }

        setError(detail);
        return;
      }

      const data = await response.json();

      setSuccessJobId(data.id);

      // Reset form
      setTitle("");
      setCompany("");
      setCity("");
      setDescription("");
      setRequiredSkills("");
      setEducationRequired("");
      setMinExperienceYears("0");
      setSalaryMin("");
      setSalaryMax("");
    } catch (err) {
      console.error(err);
      setError("Could not add this job. Check the backend is running.");
    } finally {
      setSubmitting(false);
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
          Add a Job
        </h1>

        <p className="mt-2 text-slate-600">
          Add a real job posting to CareerAI manually.
        </p>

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
              placeholder="e.g. Digital Marketing Executive"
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
              placeholder="e.g. Systems Limited"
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
                placeholder="e.g. Karachi"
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
              placeholder="What does this role involve?"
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
              placeholder="Comma-separated, e.g. Python, SQL, Excel"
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
                placeholder="e.g. Bachelor"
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
                placeholder="e.g. 40000"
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
                placeholder="e.g. 70000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? "Adding..." : "Add Job"}
          </button>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          {successJobId !== null && (
            <p className="text-sm text-green-700">
              Job added successfully (ID: {successJobId}).{" "}
              <button
                type="button"
                onClick={() => router.push(`/jobs/${successJobId}`)}
                className="underline"
              >
                View it
              </button>
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
