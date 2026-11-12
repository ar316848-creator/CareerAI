"use client";

import { useEffect, useState } from "react";

const API_URL = "/api";

type Job = {
  id: number;
  title: string;
  company: string;
  city: string | null;
  description: string | null;
  required_skills: string | null;
  education_required: string | null;
  salary_min: number | null;
  salary_max: number | null;
  job_type: string | null;
  created_at: string;
};

type Recommendation = {
  job_id: number;
  title: string;
  company: string;
  city: string | null;
  match_score: number;
  match_level: string;
};

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  const [recommendations, setRecommendations] = useState<
    Recommendation[]
  >([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("");

  function loadRecommendations() {
    const token = localStorage.getItem("careerai_token");

    if (!token) return;

    setLoadingRecs(true);

    fetch(`${API_URL}/recommended-jobs`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Failed to load recommendations");
        }
        return response.json();
      })
      .then((data) => {
        setRecommendations(data.recommendations || []);
      })
      .catch(() => {
        setRecommendations([]);
      })
      .finally(() => {
        setLoadingRecs(false);
      });
  }

  function loadJobs() {
    const params = new URLSearchParams();

    if (searchTerm.trim()) {
      params.set("search", searchTerm.trim());
    }

    if (cityFilter.trim()) {
      params.set("city", cityFilter.trim());
    }

    if (jobTypeFilter.trim()) {
      params.set("job_type", jobTypeFilter.trim());
    }

    const queryString = params.toString();

    const url =
      API_URL + "/jobs" + (queryString ? `?${queryString}` : "");

    setLoadingJobs(true);
    setJobsError("");

    fetch(url)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Failed to load jobs");
        }

        return response.json();
      })
      .then((data) => {
        setJobs(data.jobs || []);
      })
      .catch(() => {
        setJobsError(
          "Unable to load jobs. Please make sure the CareerAI backend is running."
        );
      })
      .finally(() => {
        setLoadingJobs(false);
      });
  }

  useEffect(() => {
    loadJobs();

    const loggedIn = !!localStorage.getItem("careerai_token");
    setIsLoggedIn(loggedIn);

    if (loggedIn) {
      loadRecommendations();
    }

    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowInstallPrompt(false);
    }
  };

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    loadJobs();
  }

  const goTo = (path: string) => {
    window.location.href = path;
  };

  const handleLogout = () => {
    localStorage.removeItem("careerai_token");
    localStorage.removeItem("careerai_user");
    setIsLoggedIn(false);
    window.location.reload();
  };

  const goToUploadCv = () => {
    const token = localStorage.getItem("careerai_token");

    if (token) {
      window.location.href = "/upload-cv";
    } else {
      window.location.href = "/signup";
    }
  };

  const scrollToJobs = () => {
    document
      .getElementById("jobs")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const openJob = (jobId: number) => {
    window.location.href = `/jobs/${jobId}`;
  };

  return (
    <main className="min-h-screen bg-white text-slate-900">

      {/* Navbar */}
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <button
            onClick={() => goTo("/")}
            className="text-2xl font-bold tracking-tight"
          >
            Career<span className="text-amber-600">AI</span>
          </button>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-8 md:flex">

            <a
              href="#how-it-works"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              How it works
            </a>

            <a
              href="#jobs"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              Find Jobs
            </a>

            <a
              href="#agent"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              AI Career Agent
            </a>

            {isLoggedIn ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => goTo("/dashboard")}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Dashboard
                </button>
                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-red-600"
                >
                  Logout
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => goTo("/login")}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium hover:bg-slate-50"
                >
                  Login
                </button>

                <button
                  onClick={() => goTo("/signup")}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Get Started
                </button>
              </>
            )}

          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg border border-slate-300 px-3 py-2 md:hidden"
          >
            Menu
          </button>
        </div>

        {/* Mobile Navigation */}
        {menuOpen && (
          <div className="border-t border-slate-200 px-6 py-4 md:hidden">
            <div className="flex flex-col gap-4">

              <a
                href="#how-it-works"
                onClick={() => setMenuOpen(false)}
              >
                How it works
              </a>

              <a
                href="#jobs"
                onClick={() => setMenuOpen(false)}
              >
                Find Jobs
              </a>

              <a
                href="#agent"
                onClick={() => setMenuOpen(false)}
              >
                AI Career Agent
              </a>

              {isLoggedIn ? (
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => goTo("/dashboard")}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-white"
                  >
                    Dashboard
                  </button>
                  <button
                    onClick={handleLogout}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-red-600"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => goTo("/login")}
                    className="rounded-lg border border-slate-300 px-4 py-2"
                  >
                    Login
                  </button>

                  <button
                    onClick={() => goTo("/signup")}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-white"
                  >
                    Get Started
                  </button>
                </>
              )}

            </div>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section className="bg-amber-50">
        <div className="mx-auto max-w-7xl px-6 py-24 lg:py-32">

          <div className="max-w-4xl">

            <div className="mb-6 inline-flex rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700">
              AI-powered careers, built for Pakistan
            </div>

            <h1 className="text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
              Find a job that actually
              <span className="text-amber-600"> fits you.</span>
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-600">
              Upload your CV and let our AI analyze your skills, experience and
              goals. Discover jobs matched specifically to you — and get help
              applying.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">

              <button
                onClick={goToUploadCv}
                className="rounded-xl bg-amber-500 px-7 py-4 font-semibold text-slate-900 shadow-sm hover:bg-amber-400"
              >
                Upload My CV
              </button>

              <button
                onClick={scrollToJobs}
                className="rounded-xl border border-slate-300 bg-white px-7 py-4 font-semibold hover:bg-slate-50"
              >
                Explore Jobs
              </button>

            </div>

            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-500">
              <span>✓ AI CV analysis</span>
              <span>✓ Personalized job matching</span>
              <span>✓ Pakistan-focused</span>
            </div>

          </div>
        </div>
      </section>

      {/* Recommended For You (AI-powered) */}
      {isLoggedIn && recommendations.length > 0 && (
        <section className="border-b border-slate-100 bg-white px-6 py-14">
          <div className="mx-auto max-w-7xl">

            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-slate-900">
                AI
              </span>
              <p className="text-sm font-semibold text-amber-700">
                PICKED FOR YOU
              </p>
            </div>

            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Your best matches right now.
            </h2>

            <p className="mt-2 text-slate-600">
              Based on your profile and skills — no searching needed.
            </p>

            <div className="mt-8 flex gap-4 overflow-x-auto pb-2">
              {recommendations.map((rec) => (
                <button
                  key={rec.job_id}
                  onClick={() => openJob(rec.job_id)}
                  className="flex w-72 shrink-0 flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                      {rec.match_score}% match
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold">
                    {rec.title}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {rec.company}
                  </p>

                  <p className="mt-3 text-sm text-slate-600">
                    📍 {rec.city || "Pakistan"}
                  </p>

                  <span className="mt-4 text-sm font-semibold text-amber-700">
                    View match →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {loadingRecs && isLoggedIn && (
        <section className="border-b border-slate-100 px-6 py-14 text-center text-slate-400">
          Finding your best matches...
        </section>
      )}

      {/* How it works */}
      <section id="how-it-works" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">

          <div className="max-w-2xl">

            <p className="font-semibold text-amber-700">
              HOW IT WORKS
            </p>

            <h2 className="mt-3 text-4xl font-bold tracking-tight">
              From CV to career opportunity.
            </h2>

            <p className="mt-4 text-slate-600">
              We turn your CV and career goals into personalized job
              recommendations.
            </p>

          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">

            <FeatureCard
              number="01"
              title="Upload your CV"
              description="Upload your existing CV and tell us what kind of job you are looking for."
            />

            <FeatureCard
              number="02"
              title="AI finds your matches"
              description="Our AI analyzes your profile and compares it with available jobs."
            />

            <FeatureCard
              number="03"
              title="Apply with confidence"
              description="Get match scores, skill gaps, CV improvements and application support."
            />

          </div>
        </div>
      </section>

      {/* AI Agent */}
      <section
        id="agent"
        className="bg-slate-900 px-6 py-24 text-white"
      >
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-2 lg:items-center">

          <div>

            <p className="font-semibold text-amber-400">
              YOUR AI CAREER AGENT
            </p>

            <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
              Your personal career assistant.
            </h2>

            <p className="mt-6 text-lg leading-8 text-slate-300">
              Tell your AI agent what you want. It can analyze your CV, search
              for suitable opportunities, identify skill gaps, prepare you for
              interviews and help manage your applications.
            </p>

            <button
              onClick={() => goTo(isLoggedIn ? "/chat" : "/login")}
              className="mt-8 rounded-xl bg-amber-500 px-7 py-4 font-semibold text-slate-900 hover:bg-amber-400"
            >
              Meet Your AI Agent
            </button>

          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-800 p-6 shadow-xl">

            <div className="mb-5 flex items-center gap-3">

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 font-bold text-slate-900">
                AI
              </div>

              <div>
                <p className="font-semibold">
                  Career Agent
                </p>

                <p className="text-xs text-slate-400">
                  Online
                </p>
              </div>

            </div>

            <div className="space-y-4">

              <div className="rounded-xl bg-slate-700 p-4 text-sm text-slate-200">
                I can analyze your profile and find suitable jobs.
              </div>

              <div className="rounded-xl bg-amber-500 p-4 text-sm text-slate-900">
                Your matches will be ranked using your actual skills and
                experience.
              </div>

              <div className="rounded-xl bg-slate-700 p-4 text-sm text-slate-200">
                I can also show you which skills are missing before you apply.
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* Jobs */}
      <section id="jobs" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

            <div>

              <p className="font-semibold text-amber-700">
                JOB MATCHING
              </p>

              <h2 className="mt-3 text-4xl font-bold tracking-tight">
                Jobs available on CareerAI.
              </h2>

              <p className="mt-4 text-slate-600">
                Browse real jobs currently stored in the CareerAI database.
              </p>

            </div>

          </div>

          {/* SEARCH + FILTERS */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row"
          >
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, company, or skill"
              className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm"
            />

            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="City"
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm sm:w-40"
            />

            <select
              value={jobTypeFilter}
              onChange={(e) => setJobTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm sm:w-44"
            >
              <option value="">Any job type</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
              <option value="Internship">Internship</option>
            </select>

            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Search
            </button>
          </form>

          {loadingJobs && (
            <div className="mt-12 rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              Loading jobs...
            </div>
          )}

          {jobsError && (
            <div className="mt-12 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
              {jobsError}
            </div>
          )}

          {!loadingJobs && !jobsError && jobs.length === 0 && (
            <div className="mt-12 rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              No jobs found. Try a different search.
            </div>
          )}

          {!loadingJobs && !jobsError && jobs.length > 0 && (
            <div className="mt-12 grid gap-6 lg:grid-cols-3">

              {jobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onViewJob={openJob}
                />
              ))}

            </div>
          )}

        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-7xl rounded-3xl bg-slate-900 px-8 py-16 text-center text-white">

          <h2 className="text-4xl font-bold tracking-tight">
            Your next opportunity could be closer than you think.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-slate-300">
            Create your profile, upload your CV and let AI find opportunities
            that actually fit your skills.
          </p>

          <button
            onClick={() => goTo("/signup")}
            className="mt-8 rounded-xl bg-amber-500 px-7 py-4 font-semibold text-slate-900 hover:bg-amber-400"
          >
            Get Started
          </button>

        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-sm text-slate-500 md:flex-row">

          <p>
            © 2026 CareerAI. Built for the future of work in Pakistan.
          </p>

          <div className="flex flex-wrap gap-6 font-medium">
            <a href="/about" className="hover:text-amber-700 transition">About</a>
            <a href="/contact" className="hover:text-amber-700 transition">Contact</a>
            <a href="/pricing" className="hover:text-amber-700 transition">Pricing</a>
            <a href="/privacy" className="hover:text-amber-700 transition">Privacy</a>
            <a href="/terms" className="hover:text-amber-700 transition">Terms</a>
          </div>

        </div>
      </footer>

      {showInstallPrompt && (
        <aside aria-label="Install App Prompt" className="fixed bottom-4 left-4 right-4 z-50 flex items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 text-white shadow-2xl sm:left-auto sm:right-6 sm:w-96">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📱</span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-amber-400">
                CareerAI App
              </p>
              <p className="text-xs text-slate-300">
                Install on your phone for quick 1-click access!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleInstallApp}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-amber-400 transition"
            >
              Install
            </button>
            <button
              onClick={() => setShowInstallPrompt(false)}
              className="px-1 text-xs text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
        </aside>
      )}

    </main>
  );
}

function FeatureCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 p-7">

      <div className="text-sm font-bold text-amber-700">
        {number}
      </div>

      <h3 className="mt-5 text-xl font-bold">
        {title}
      </h3>

      <p className="mt-3 leading-7 text-slate-600">
        {description}
      </p>

    </div>
  );
}

function JobCard({
  job,
  onViewJob,
}: {
  job: Job;
  onViewJob: (jobId: number) => void;
}) {
  const salary =
    job.salary_min !== null && job.salary_max !== null
      ? `Rs. ${job.salary_min.toLocaleString()} – ${job.salary_max.toLocaleString()}`
      : "Salary not specified";

  return (
    <div className="rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:shadow-lg">

      <div className="flex items-start justify-between gap-4">

        <div>

          <h3 className="text-xl font-bold">
            {job.title}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {job.company}
          </p>

        </div>

        <div className="rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-700">
          New
        </div>

      </div>

      <div className="mt-6 space-y-2 text-sm text-slate-600">

        <p>
          📍 {job.city || "Pakistan"}
        </p>

        <p>
          💰 {salary}
        </p>

        <p>
          💼 {job.job_type || "Job"}
        </p>

      </div>

      {job.description && (
        <p className="mt-5 line-clamp-3 text-sm leading-6 text-slate-500">
          {job.description}
        </p>
      )}

      <button
        onClick={() => onViewJob(job.id)}
        className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
      >
        View Job
      </button>

    </div>
  );
}
