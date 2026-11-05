path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\app\dashboard\page.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target = """          <button
            onClick={logout}
            className="text-sm text-slate-500 hover:text-red-600"
          >
            Log out
          </button>"""

replacement = """          <div className="flex items-center gap-3">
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
          </div>"""

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("DASHBOARD_UPGRADE_BTN_ADDED")
else:
    print("TARGET_NOT_FOUND")
