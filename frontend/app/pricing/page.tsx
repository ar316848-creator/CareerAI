"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/api";

export default function PricingPage() {
  const router = useRouter();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("CareerAI Pro Monthly (Rs. 999)");
  const [copiedField, setCopiedField] = useState("");
  const [trxId, setTrxId] = useState("");
  const [activating, setActivating] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(""), 2000);
  };

  const handleActivatePro = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    const token = localStorage.getItem("careerai_token");
    if (!token) {
      alert("Please login first to activate Pro on your account.");
      router.push("/login");
      return;
    }

    if (!trxId.trim() || trxId.trim().length < 6) {
      setErrorMessage("Please enter a valid Transaction ID / Reference No. (at least 6 characters).");
      return;
    }

    setActivating(true);

    try {
      const res = await fetch(`${API_URL}/subscription/activate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          transaction_id: trxId.trim(),
          plan: selectedPlan,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Activation failed. Please check your Transaction ID.");
      }

      setStatusMessage("🎉 " + data.message);
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred during activation.");
    } finally {
      setActivating(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* HEADER / NAVBAR */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <button
            onClick={() => router.push("/")}
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            Career<span className="text-amber-600">AI</span>
          </button>
          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
          >
            Dashboard
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="mx-auto max-w-4xl px-6 pt-16 text-center">
        <span className="inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
          CareerAI Plans & Pricing
        </span>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl text-slate-900 tracking-tight">
          Invest in your career. <br />
          <span className="text-amber-600">Land jobs 3x faster.</span>
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
          Start for free, or unlock unlimited AI CV reviews, priority job ranking, and unlimited applications.
        </p>
      </section>

      {/* PRICING CARDS */}
      <section className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-8 px-6 md:grid-cols-2">
        {/* FREE PLAN */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Starter (Free)</h3>
            <p className="mt-2 text-sm text-slate-500">
              Essential tools for Pakistani job seekers starting out.
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-slate-900">Rs. 0</span>
              <span className="text-sm text-slate-500">/ forever</span>
            </div>

            <ul className="mt-8 space-y-3.5 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> Up to 5 Job Applications / month
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> 10 Saved Jobs
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> 1 AI CV Analysis & Score
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> 5 AI Career Agent chats / day
              </li>
              <li className="flex items-center gap-2.5 text-slate-400">
                <span>✕</span> No detailed interview prep
              </li>
            </ul>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="mt-8 w-full rounded-xl border border-slate-300 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Current Plan
          </button>
        </div>

        {/* PRO PLAN */}
        <div className="relative flex flex-col justify-between rounded-2xl border-2 border-amber-500 bg-white p-8 shadow-xl">
          <div className="absolute -top-3.5 right-6 rounded-full bg-amber-500 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">
            Most Popular ⭐
          </div>

          <div>
            <h3 className="text-xl font-bold text-slate-900">CareerAI Pro</h3>
            <p className="mt-2 text-sm text-slate-500">
              Unlimited AI power to crack interviews and get hired quickly.
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-slate-900">Rs. 999</span>
              <span className="text-sm text-slate-500">/ month</span>
            </div>

            <ul className="mt-8 space-y-3.5 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> <strong>Unlimited</strong> Job Applications
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> <strong>Unlimited</strong> Saved Jobs
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> <strong>Unlimited</strong> AI CV Analyses & Detailed Tips
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> <strong>Unlimited</strong> 24/7 AI Career Agent Chat
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> <strong>Priority Candidate Badge</strong> to Employers
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-emerald-600 font-bold">✓</span> AI Interview Question Predictor
              </li>
            </ul>
          </div>

          <button
            onClick={() => {
              setSelectedPlan("CareerAI Pro Monthly (Rs. 999)");
              setShowPaymentModal(true);
            }}
            className="mt-8 w-full rounded-xl bg-amber-500 py-3.5 text-sm font-bold text-slate-900 hover:bg-amber-400 shadow-md transition"
          >
            Upgrade to Pro Now 🚀
          </button>
        </div>
      </section>

      {/* AUTOMATIC PAYMENT MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowPaymentModal(false);
                setStatusMessage("");
                setErrorMessage("");
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-lg font-bold"
            >
              ✕
            </button>

            <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-emerald-800">
              Instant Auto-Activation
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Activate {selectedPlan}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Transfer Rs. 999 via any app (EasyPaisa, JazzCash, SadaPay, NayaPay, or Bank) and enter your Transaction ID below for instant activation!
            </p>

            {/* BANK DETAILS (NO PHONE NUMBER EXPOSED) */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">Bank Name</p>
                  <p className="text-sm font-bold text-slate-900">Bank AL Habib Limited</p>
                </div>
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                  Raast / 1Link
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Account Title</p>
                <p className="text-sm font-bold text-slate-900">AbdulRehman</p>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">Account Number</p>
                  <p className="font-mono text-sm font-bold text-slate-900">12450981000623019</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard("12450981000623019", "Account")}
                  className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-100 transition"
                >
                  {copiedField === "Account" ? "✓ Copied" : "Copy"}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">IBAN</p>
                  <p className="font-mono text-xs font-bold text-slate-900">PK90BAHL1245098100062301</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard("PK90BAHL1245098100062301", "IBAN")}
                  className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-100 transition"
                >
                  {copiedField === "IBAN" ? "✓ Copied" : "Copy"}
                </button>
              </div>

              {/* SUPPORTED APPS BADGES */}
              <div className="pt-2 border-t border-slate-200">
                <p className="text-[11px] text-slate-500">
                  Transfer easily using: <strong>EasyPaisa, JazzCash, SadaPay, NayaPay</strong> (Go to Send Money → Bank Transfer → Bank AL Habib).
                </p>
              </div>
            </div>

            {/* INSTANT ACTIVATION FORM */}
            <form onSubmit={handleActivatePro} className="mt-5 space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Enter Transaction ID / Reference No.
                </label>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="e.g. 28491823 or BAHL-10928"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  You can find this in your bank / wallet SMS or transfer receipt.
                </p>
              </div>

              {statusMessage && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm font-semibold text-emerald-800">
                  {statusMessage}
                </div>
              )}

              {errorMessage && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm font-semibold text-red-700">
                  ✕ {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={activating}
                className="w-full rounded-xl bg-amber-500 py-3.5 text-sm font-bold text-slate-900 hover:bg-amber-400 disabled:opacity-60 shadow-md transition"
              >
                {activating ? "Verifying Transaction..." : "Verify & Activate Pro Now ⚡"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
