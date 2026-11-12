"use client";

import { useRouter } from "next/navigation";

export default function PrivacyPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <button
            onClick={() => router.push("/")}
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            Career<span className="text-amber-600">AI</span>
          </button>
          <button
            onClick={() => router.push("/")}
            className="text-sm font-semibold text-amber-700 hover:text-amber-800"
          >
            ← Back to Home
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 pt-16">
        <span className="inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
          Trust & Security
        </span>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl text-slate-900 tracking-tight">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: 2026</p>

        <div className="mt-8 space-y-6 text-sm text-slate-700 leading-relaxed rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-900">1. Information We Collect</h3>
            <p className="mt-1">
              We collect information you provide directly to us: your name, email address, phone number, city, 
              education, work experience, and any CV / resume document you upload.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">2. How We Use Your Data</h3>
            <p className="mt-1">
              Your uploaded CV text and profile data are processed solely to calculate job match scores, 
              generate AI interview preparation questions, provide CV improvement advice, and deliver career guidance.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">3. We Never Sell Your Data</h3>
            <p className="mt-1">
              CareerAI does not sell, rent, or trade your personal data or CVs to third-party advertisers. 
              Your profile is only shared with employers when you choose to apply for their job opening.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">4. Data Control</h3>
            <p className="mt-1">
              You can update or edit your profile details at any time through your Profile Settings. 
              If you wish to delete your account, you can contact our support team.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
