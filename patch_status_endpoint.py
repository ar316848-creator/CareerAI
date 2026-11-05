path = r"C:\Users\Administrator\Desktop\AI-Career-App\backend\main.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target = """    finally:

        db.close()


# ============================================================
# EDIT / DELETE JOB (only for the job's poster)"""

endpoint_code = """    finally:

        db.close()


# ============================================================
# UPDATE APPLICATION STATUS (only for the job's poster)
# ============================================================

class ApplicationStatusUpdateRequest(BaseModel):
    status: str


@app.patch("/applications/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatusUpdateRequest,
    user_id: int = Depends(get_current_user),
):
    allowed_statuses = ["Applied", "Reviewed", "Shortlisted", "Rejected", "Hired"]
    new_status = data.status.strip().title()

    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(allowed_statuses)}",
        )

    db = SessionLocal()
    try:
        application = (
            db.query(Application)
            .filter(Application.id == application_id)
            .first()
        )
        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found",
            )

        job = (
            db.query(Job)
            .filter(Job.id == application.job_id)
            .first()
        )
        if not job or job.posted_by_user_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to update applications for this job",
            )

        application.status = new_status
        db.commit()
        db.refresh(application)

        return {
            "message": f"Application status updated to {new_status}",
            "application_id": application.id,
            "status": application.status,
        }

    finally:
        db.close()


# ============================================================
# EDIT / DELETE JOB (only for the job's poster)"""

if target in text:
    text = text.replace(target, endpoint_code, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("STATUS_ENDPOINT_ADDED")
else:
    print("TARGET_NOT_FOUND")
