path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\app\signup\page.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target = 'className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"'
replacement = 'className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"'

if target in text:
    text = text.replace(target, replacement)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("SIGNUP_INPUT_TEXT_FIXED")
else:
    print("TARGET_NOT_FOUND")
