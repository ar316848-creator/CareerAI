path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\app\dashboard\page.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target = """          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Your profile
          </h2>"""

replacement = """          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              Your profile
            </h2>
            <button
              onClick={() => router.push("/profile")}
              className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition"
            >
              ✎ Edit Profile
            </button>
          </div>"""

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("DASHBOARD_EDIT_BUTTON_ADDED")
else:
    print("TARGET_NOT_FOUND")
