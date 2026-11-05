path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\next.config.ts"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target = 'allowedDevOrigins: ["overtly-earmuff-quintet.ngrok-free.dev"]'
replacement = 'allowedDevOrigins: ["overtly-earmuff-quintet.ngrok-free.dev", "careerai-pk.loca.lt", "*.loca.lt"]'

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("CONFIG_UPDATED")
else:
    print("TARGET_NOT_FOUND")
