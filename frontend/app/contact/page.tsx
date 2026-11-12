"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ContactPage() {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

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
          Get in Touch
        </span>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl text-slate-900 tracking-tight">
          We would love to hear from you.
        </h1>
        <p className="mt-3 text-slate-600">
          Have questions about your Pro subscription, employer hiring, or career advice? Send us a message.
        </p>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          {submitted ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center">
              <span className="text-3xl">✓</span>
              <h3 className="mt-3 text-lg font-bold text-emerald-900">Message Received!</h3>
              <p className="mt-1 text-sm text-emerald-700">
                Thank you for reaching out. The CareerAI team will get back to you shortly.
              </p>
              <button
                onClick={() => router.push("/")}
                className="mt-6 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Back to Homepage
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ali Ahmed"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ali@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help you?"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-amber-500 py-3.5 text-sm font-bold text-slate-900 hover:bg-amber-400 shadow-md transition"
              >
                Send Message 🚀
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
