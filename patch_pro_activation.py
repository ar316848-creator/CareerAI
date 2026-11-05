path = r"C:\Users\Administrator\Desktop\AI-Career-App\backend\main.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target1 = """            "skills": user.skills,
            "experience": user.experience,
            "experience_years": user.experience_years,
        }"""

replace1 = """            "skills": user.skills,
            "experience": user.experience,
            "experience_years": user.experience_years,
            "is_premium": bool(user.is_premium),
        }"""

target2 = """# ============================================================
# UPDATE PROFILE
# ============================================================

@app.put("/profile")"""

replace2 = """# ============================================================
# ACTIVATE PRO SUBSCRIPTION (AUTOMATIC VIA TRANSACTION ID)
# ============================================================

class ActivateProRequest(BaseModel):
    transaction_id: str
    plan: str | None = "CareerAI Pro Monthly"


@app.post("/subscription/activate")
def activate_pro_subscription(
    data: ActivateProRequest,
    user_id: int = Depends(get_current_user),
):
    trx_id = data.transaction_id.strip()

    if len(trx_id) < 6:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid Transaction / Reference ID (at least 6 characters).",
        )

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        user.is_premium = True
        db.commit()
        db.refresh(user)

        return {
            "message": "Pro Activated Successfully! Welcome to CareerAI Pro.",
            "is_premium": True,
            "transaction_id": trx_id,
            "plan": data.plan,
        }
    finally:
        db.close()


# ============================================================
# UPDATE PROFILE
# ============================================================

@app.put("/profile")"""

if target1 in text and target2 in text:
    text = text.replace(target1, replace1, 1)
    text = text.replace(target2, replace2, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("BACKEND_PRO_AUTO_ACTIVATION_ADDED")
else:
    print("TARGET_NOT_MATCHED")
