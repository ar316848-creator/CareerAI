"use client";

import { useRouter } from "next/navigation";

export default function TermsPage() {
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
          User Agreement
        </span>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl text-slate-900 tracking-tight">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: 2026</p>

        <div className="mt-8 space-y-6 text-sm text-slate-700 leading-relaxed rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-900">1. Acceptance of Terms</h3>
            <p className="mt-1">
              By accessing or using CareerAI, you agree to comply with these Terms of Service. 
              If you do not agree, please do not use the platform.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">2. Job Seeker Accounts</h3>
            <p className="mt-1">
              Users must provide accurate, truthful details regarding their skills and experience. 
              Our AI acts as an advisor; the platform does not guarantee job placement or employment offers.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">3. Employer Responsibilities</h3>
            <p className="mt-1">
              Employers must post genuine, lawful job openings in Pakistan. Fraudulent job posts, 
              charging fees to candidates, or misrepresenting roles will result in immediate termination of the employer account.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">4. Pro Subscriptions & Payments</h3>
            <p className="mt-1">
              Pro subscriptions provide unlimited AI features and applications. Payments made via bank transfer 
              are subject to verification against the provided reference or transaction ID.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
