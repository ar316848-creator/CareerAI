path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\app\page.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target1 = """            <a
              href="#career-agent"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              AI Career Agent
            </a>"""

replace1 = """            <a
              href="#career-agent"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              AI Career Agent
            </a>
            <a
              href="/pricing"
              className="text-sm font-semibold text-amber-700 hover:text-amber-800"
            >
              Pricing ⭐
            </a>"""

target2 = """              <a
                href="#career-agent"
                className="text-slate-600"
                onClick={() => setMenuOpen(false)}
              >
                AI Career Agent
              </a>"""

replace2 = """              <a
                href="#career-agent"
                className="text-slate-600"
                onClick={() => setMenuOpen(false)}
              >
                AI Career Agent
              </a>
              <a
                href="/pricing"
                className="font-semibold text-amber-700"
                onClick={() => setMenuOpen(false)}
              >
                Pricing ⭐
              </a>"""

if target1 in text:
    text = text.replace(target1, replace1, 1)

if target2 in text:
    text = text.replace(target2, replace2, 1)

with open(path, "w", encoding="utf-8") as f:
    f.write(text)

print("NAVBAR_PRICING_ADDED")
