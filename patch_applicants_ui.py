path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\app\my-jobs\[id]\applicants\page.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

func_target = """  function formatDate(dateStr: string) {"""
func_code = """  async function updateStatus(applicationId: number, newStatus: string) {
    const token = localStorage.getItem("careerai_token");
    if (!token) return;

    try {
      const res = await fetch(`${API_URL}/applications/${applicationId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setApplicants((prev) =>
          prev.map((app) =>
            app.application_id === applicationId
              ? { ...app, status: newStatus }
              : app
          )
        );
      }
    } catch (e) {
      console.error(e);
    }
  }

  function formatDate(dateStr: string) {"""

badge_target = """                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    {applicant.status}
                  </span>"""

badge_replace = """                  <div className="flex items-center gap-2">
                    <select
                      value={applicant.status}
                      onChange={(e) => updateStatus(applicant.application_id, e.target.value)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold outline-none cursor-pointer transition ${
                        applicant.status === "Shortlisted"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : applicant.status === "Hired"
                          ? "border-amber-400 bg-amber-100 text-amber-900"
                          : applicant.status === "Rejected"
                          ? "border-red-300 bg-red-50 text-red-700"
                          : applicant.status === "Reviewed"
                          ? "border-sky-300 bg-sky-50 text-sky-800"
                          : "border-slate-300 bg-slate-50 text-slate-700"
                      }`}
                    >
                      <option value="Applied">Applied</option>
                      <option value="Reviewed">Reviewed</option>
                      <option value="Shortlisted">Shortlisted ⭐</option>
                      <option value="Hired">Hired 🎉</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>"""

if func_target in text and badge_target in text:
    text = text.replace(func_target, func_code, 1)
    text = text.replace(badge_target, badge_replace, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("APPLICANTS_STATUS_SELECTOR_ADDED")
else:
    print("TARGET_NOT_MATCHED")
