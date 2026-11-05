path = r"C:\Users\Administrator\Desktop\AI-Career-App\backend\main.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target = """            results.append({
                "application_id": app_row.id,
                "full_name": applicant.full_name,
                "email": applicant.email,
                "city": applicant.city,
                "education": applicant.education,
                "skills": applicant.skills,
                "experience_years": applicant.experience_years,
                "status": app_row.status,
                "applied_at": app_row.created_at,
            })

        return {
            "job_title": job.title,
            "total": len(results),
            "applicants": results,
        }"""

replacement = """            match_data = calculate_job_match(applicant, job)
            match_score = match_data.get("match_score", 0)
            match_level = match_data.get("match_level", "Good Match")
            matched_skills = match_data.get("matched_skills", [])
            missing_skills = match_data.get("missing_skills", [])

            results.append({
                "application_id": app_row.id,
                "full_name": applicant.full_name,
                "email": applicant.email,
                "city": applicant.city,
                "education": applicant.education,
                "skills": applicant.skills,
                "experience_years": applicant.experience_years,
                "status": app_row.status,
                "applied_at": app_row.created_at,
                "match_score": match_score,
                "match_level": match_level,
                "matched_skills": matched_skills,
                "missing_skills": missing_skills,
            })

        # Sort applicants so the best matching candidates appear first
        results.sort(key=lambda x: x.get("match_score", 0), reverse=True)

        return {
            "job_title": job.title,
            "total": len(results),
            "applicants": results,
        }"""

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("BACKEND_APPLICANT_MATCH_ADDED")
else:
    print("TARGET_NOT_FOUND")
