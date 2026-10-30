path = r"C:\Users\Administrator\Desktop\AI-Career-App\backend\main.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

helper_code = '''GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = "qwen/qwen3.8-27b"

class MockAIResponse:
    def __init__(self, text):
        self.status_code = 200
        self._text = text
    def json(self):
        return {"response": self._text}

def post_to_ai(url, json, timeout=120):
    if GROQ_API_KEY:
        prompt = json.get("prompt", "")
        temp = json.get("options", {}).get("temperature", 0.3)
        try:
            r = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": GROQ_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": temp,
                },
                timeout=30,
            )
            if r.status_code == 200:
                data = r.json()
                content = data["choices"][0]["message"]["content"].strip()
                if content:
                    return MockAIResponse(content)
        except Exception as e:
            print(f"Groq API Error: {e}")
    return requests.post(url, json=json, timeout=timeout)'''

top_target = '''GROQ_API_KEY = os.getenv("GROQ_API_KEY")\nGROQ_MODEL = "qwen/qwen3.8-27b"'''

if top_target in text:
    text = text.replace(top_target, helper_code, 1)

text = text.replace("requests.post(\n            OLLAMA_URL,", "post_to_ai(\n            OLLAMA_URL,")

with open(path, "w", encoding="utf-8") as f:
    f.write(text)

print("ALL_AI_FEATURES_SWITCHED_TO_GROQ_SUCCESSFULLY")
