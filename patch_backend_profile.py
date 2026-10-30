path = r"C:\Users\Administrator\Desktop\AI-Career-App\backend\main.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target1 = "class ProfileUpdateRequest(BaseModel):\n    full_name: str | None = None"
replace1 = "class ProfileUpdateRequest(BaseModel):\n    full_name: str | None = None\n    phone: str | None = None"

target2 = '"full_name": user.full_name,\n            "city": user.city,'
replace2 = '"full_name": user.full_name,\n            "phone": user.phone,\n            "city": user.city,'

target3 = """        if profile_data.full_name is not None:

            user.full_name = (
                profile_data.full_name.strip()
            )"""

replace3 = """        if profile_data.full_name is not None:

            user.full_name = (
                profile_data.full_name.strip()
            )

        if profile_data.phone is not None:

            user.phone = (
                profile_data.phone.strip() or None
            )"""

if target1 in text and target2 in text and target3 in text:
    text = text.replace(target1, replace1, 1)
    text = text.replace(target2, replace2, 1)
    text = text.replace(target3, replace3, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("BACKEND_PROFILE_PHONE_SUPPORT_ADDED")
else:
    print("TARGET_NOT_MATCHED")
