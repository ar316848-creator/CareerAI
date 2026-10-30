"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/api";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

export default function ChatPage() {
  const router = useRouter();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hi! I'm CareerAI. Ask me about CV tips, interview prep, skills to learn, or career direction. For finding specific jobs, use the search page — I don't have live job listings here.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setCheckingAuth(false);
  }, [router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();

    const text = input.trim();

    if (!text || sending) return;

    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setSending(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: text }),
      });

      if (!response.ok) {
        const text2 = await response.text();

        let detail =
          "CareerAI couldn't respond. Make sure Ollama is running, then try again.";

        try {
          const parsed = JSON.parse(text2);
          if (parsed?.detail) detail = parsed.detail;
        } catch {
          // keep default
        }

        setError(detail);
        return;
      }

      const data = await response.json();

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.reply },
      ]);
    } catch (err) {
      console.error(err);
      setError(
        "CareerAI couldn't respond. Make sure Ollama is running, then try again."
      );
    } finally {
      setSending(false);
    }
  }

  if (checkingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white text-slate-500">
        Loading...
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-white text-slate-900">

      <div className="border-b border-slate-100">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-sm text-slate-500 hover:text-slate-900"
          >
            ← Dashboard
          </button>
          <p className="text-sm font-semibold">
            Ask Career<span className="text-amber-700">AI</span>
          </p>
          <span className="w-16" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-6">
        <div className="space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={
                msg.role === "user"
                  ? "flex justify-end"
                  : "flex justify-start"
              }
            >
              <div
                className={
                  msg.role === "user"
                    ? "max-w-[80%] rounded-2xl rounded-br-sm bg-slate-900 px-4 py-2.5 text-sm text-white"
                    : "max-w-[80%] rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2.5 text-sm text-slate-800"
                }
              >
                {msg.text}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2.5 text-sm text-slate-500">
                Thinking... (can take up to a minute)
              </div>
            </div>
          )}

          {error && (
            <p className="text-center text-sm text-red-600">
              {error}
            </p>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={sendMessage}
        className="border-t border-slate-200 bg-white px-6 py-4"
      >
        <div className="mx-auto flex max-w-3xl gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about CV tips, interviews, skills to learn..."
            disabled={sending}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            Send
          </button>
        </div>
      </form>
    </main>
  );
}
