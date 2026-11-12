"use client";

import { useRouter } from "next/navigation";

export default function AboutPage() {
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

      <section className="mx-auto max-w-4xl px-6 pt-16">
        <span className="inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
          Our Mission
        </span>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl text-slate-900 tracking-tight">
          Empowering Pakistani talent <br />
          <span className="text-amber-600">with modern AI.</span>
        </h1>
        <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed">
          Finding a good job in Pakistan has traditionally depended on "sifarish" or endless manual applications with no response. 
          CareerAI is built to change that. We believe every hardworking Pakistani deserves fair, instant feedback on their CV, 
          transparent job matches, and intelligent interview preparation.
        </p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="text-3xl">🎯</span>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Skill-Based Matching</h3>
            <p className="mt-2 text-sm text-slate-600">
              We look past degrees to match your true skills with real opportunities across Karachi, Lahore, Islamabad, and nationwide.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="text-3xl">⚡</span>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Instant AI Career Agent</h3>
            <p className="mt-2 text-sm text-slate-600">
              Get 24/7 personalized CV reviews, interview questions, and salary guidance calibrated for the Pakistani job market.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="text-3xl">🇵🇰</span>
            <h3 className="mt-4 text-lg font-bold text-slate-900">100% Pakistan Focused</h3>
            <p className="mt-2 text-sm text-slate-600">
              From local currency salaries to local industries, everything in CareerAI is tailored for the youth and professionals of Pakistan.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
