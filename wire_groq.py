path = r"C:\Users\Administrator\Desktop\AI-Career-App\backend\main.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

top_target = 'OLLAMA_SKILL_MATCH_MODEL = "gemma3:4b"'
top_replace = 'OLLAMA_SKILL_MATCH_MODEL = "gemma3:4b"\n\nGROQ_API_KEY = os.getenv("GROQ_API_KEY")\nGROQ_MODEL = "qwen/qwen3.8-27b"'

chat_target = '    try:\n\n        response = requests.post(\n            OLLAMA_URL,\n            json={\n                "model": OLLAMA_MODEL,\n                "prompt": prompt,\n                "stream": False,\n                "options": {\n                    "temperature": 0.4,'

groq_call = '''    if GROQ_API_KEY:
        try:
            groq_resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": GROQ_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.4,
                },
                timeout=25,
            )
            if groq_resp.status_code == 200:
                groq_reply = groq_resp.json()["choices"][0]["message"]["content"].strip()
                if groq_reply:
                    return groq_reply
        except Exception as e:
            print(f"Groq Chat Error: {e}")

'''

chat_replace = groq_call + chat_target

if top_target in text and chat_target in text:
    text = text.replace(top_target, top_replace, 1)
    text = text.replace(chat_target, chat_replace, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("GROQ_CHAT_INTEGRATED_SUCCESSFULLY")
else:
    print("TARGET_NOT_MATCHED")
