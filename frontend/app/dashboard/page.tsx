"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/api";

type Profile = {
  user_id: number;
  email: string;
  full_name: string;
  city: string | null;
  education: string | null;
  salary_target: number | null;
  skills: string | null;
  experience: string | null;
  experience_years: number | null;
};

type SavedJob = {
  saved_id: number;
  job_id: number;
  title: string;
  company: string;
};

type ApplicationItem = {
  application_id: number;
  job_id: number;
  job_title: string | null;
  company: string | null;
  status: string;
  created_at: string;
};

function profileCompletion(profile: Profile | null) {
  if (!profile) return 0;

  const fields = [
    profile.city,
    profile.education,
    profile.skills,
    profile.experience,
    profile.experience_years !== null
      ? String(profile.experience_years)
      : null,
  ];

  const filled = fields.filter(
    (f) => f !== null && f !== undefined && f !== ""
  ).length;

  return Math.round((filled / fields.length) * 100);
}

function completionMessage(pct: number) {
  if (pct >= 100) return "Your profile is complete.";
  if (pct >= 60) return "Almost there — a little more and you're ready.";
  if (pct >= 20) return "Keep going — a fuller profile means better matches.";
  return "Let's get your profile started.";
}

export default function DashboardPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
    loadDashboard(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function loadDashboard(token: string) {
    setLoading(true);

    try {
      const headers = { Authorization: `Bearer ${token}` };

      const [profileRes, savedRes, appsRes] = await Promise.all([
        fetch(`${API_URL}/me`, { headers }),
        fetch(`${API_URL}/saved-jobs`, { headers }),
        fetch(`${API_URL}/applications`, { headers }),
      ]);

      if (profileRes.ok) {
        setProfile(await profileRes.json());
      }

      if (savedRes.ok) {
        const data = await savedRes.json();
        setSavedJobs((data.saved_jobs || []).slice(0, 6));
      }

      if (appsRes.ok) {
        const data = await appsRes.json();
        setApplications((data.applications || []).slice(0, 5));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("careerai_token");
    router.push("/");
  }

  function formatDate(dateStr: string) {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  if (checkingAuth || loading) {
    return (
      <main className="min-h-screen bg-white">
        <div className="mx-auto max-w-5xl px-6 py-24 text-center text-slate-500">
          Loading your dashboard...
        </div>
      </main>
    );
  }

  const completion = profileCompletion(profile);
  const firstName = profile?.full_name?.split(" ")[0] || "";

  return (
    <main className="min-h-screen bg-white text-slate-900">

      {/* TOP BAR */}
      <div className="border-b border-slate-100">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <button
            onClick={() => router.push("/")}
            className="text-lg font-bold tracking-tight"
          >
            Career<span className="text-amber-600">AI</span>
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/pricing")}
              className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-900 hover:bg-amber-400 shadow-sm transition"
            >
              ⭐ Upgrade to Pro
            </button>
            <button
              onClick={logout}
              className="text-sm text-slate-500 hover:text-red-600"
            >
              Log out
            </button>
          </div>
        </div>
      </div>

      {/* PROGRESS HERO */}
      <div className="bg-amber-50">
        <div className="mx-auto max-w-5xl px-6 py-12">
          <p className="text-sm font-medium text-amber-700">
            Welcome back{firstName ? `, ${firstName}` : ""}
          </p>

          <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
            <span className="text-6xl font-bold tracking-tight text-slate-900">
              {completion}%
            </span>
            <span className="pb-2 text-lg text-slate-600">
              profile ready
            </span>
          </div>

          <p className="mt-2 text-slate-600">
            {completionMessage(completion)}
          </p>

          {/* Path-style progress track */}
          <div className="mt-6 flex items-center gap-1.5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full ${
                  i < Math.round(completion / 10)
                    ? "bg-amber-500"
                    : "bg-amber-100"
                }`}
              />
            ))}
          </div>

          {completion < 100 && (
            <button
              onClick={() => router.push("/upload-cv")}
              className="mt-6 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-400"
            >
              Finish your profile
            </button>
          )}
        </div>
      </div>

      {/* QUICK LINKS */}
      <div className="border-b border-slate-100">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-3 px-6 py-5">
          <button
            onClick={() => router.push("/")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Browse Jobs
          </button>
          <button
            onClick={() => router.push("/chat")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Ask CareerAI
          </button>
          <button
            onClick={() => router.push("/saved-jobs")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Saved Jobs
          </button>
          <button
            onClick={() => router.push("/applications")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            My Applications
          </button>
          <button
            onClick={() => router.push("/upload-cv")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Upload / Update CV
          </button>
          <button
            onClick={() => router.push("/add-job")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Add a Job
          </button>
          <button
            onClick={() => router.push("/my-jobs")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            My Posted Jobs
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="mx-auto grid max-w-5xl gap-10 px-6 py-12 lg:grid-cols-[1fr_280px]">

        {/* LEFT: ACTIVITY */}
        <div>
          {/* SAVED JOBS — horizontal chip strip */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Saved jobs</h2>
              <button
                onClick={() => router.push("/saved-jobs")}
                className="text-sm font-medium text-amber-700 hover:underline"
              >
                View all
              </button>
            </div>

            {savedJobs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Nothing saved yet — browse jobs and tap Save to keep
                track of ones you like.
              </p>
            ) : (
              <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                {savedJobs.map((job) => (
                  <button
                    key={job.saved_id}
                    onClick={() => router.push(`/jobs/${job.job_id}`)}
                    className="shrink-0 rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-amber-300 hover:bg-amber-50"
                  >
                    <p className="text-sm font-semibold">
                      {job.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {job.company}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* APPLICATIONS — activity list */}
          <div className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Applications</h2>
              <button
                onClick={() => router.push("/applications")}
                className="text-sm font-medium text-amber-700 hover:underline"
              >
                View all
              </button>
            </div>

            {applications.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                You haven&apos;t applied to anything yet.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-slate-100">
                {applications.map((app) => (
                  <div
                    key={app.application_id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {app.job_title || "Job removed"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {app.company} · {formatDate(app.created_at)}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: PROFILE SNAPSHOT */}
        <div className="border-l-2 border-amber-500 pl-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              Your profile
            </h2>
            <button
              onClick={() => router.push("/profile")}
              className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition"
            >
              ✎ Edit Profile
            </button>
          </div>

          <p className="mt-3 text-sm text-slate-500">Email</p>
          <p className="text-sm font-medium">{profile?.email}</p>

          <p className="mt-3 text-sm text-slate-500">City</p>
          <p className="text-sm font-medium">
            {profile?.city || "Not set"}
          </p>

          <p className="mt-3 text-sm text-slate-500">Education</p>
          <p className="text-sm font-medium">
            {profile?.education || "Not set"}
          </p>

          <p className="mt-3 text-sm text-slate-500">Experience</p>
          <p className="text-sm font-medium">
            {profile?.experience_years !== null &&
            profile?.experience_years !== undefined
              ? `${profile.experience_years} year(s)`
              : "Not set"}
          </p>

          <p className="mt-3 text-sm text-slate-500">Skills</p>
          <p className="text-sm font-medium">
            {profile?.skills || "Upload your CV to detect skills"}
          </p>

          <button
            onClick={() => router.push("/upload-cv")}
            className="mt-5 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Update CV / skills
          </button>
        </div>
      </div>
    </main>
  );
}
