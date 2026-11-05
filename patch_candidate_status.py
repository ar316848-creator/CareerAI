path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\app\applications\page.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target = """                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    {app.status}
                  </span>"""

replacement = """                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold tracking-wide ${
                      app.status === "Shortlisted"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : app.status === "Hired"
                        ? "bg-amber-100 text-amber-900 border border-amber-400"
                        : app.status === "Rejected"
                        ? "bg-red-50 text-red-700 border border-red-200"
                        : app.status === "Reviewed"
                        ? "bg-sky-50 text-sky-800 border border-sky-200"
                        : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    {app.status === "Shortlisted"
                      ? "Shortlisted ⭐"
                      : app.status === "Hired"
                      ? "Hired 🎉"
                      : app.status === "Rejected"
                      ? "Rejected"
                      : app.status || "Applied"}
                  </span>"""

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("CANDIDATE_STATUS_BADGES_ADDED")
else:
    print("TARGET_NOT_MATCHED")
