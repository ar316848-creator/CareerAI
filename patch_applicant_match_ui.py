path = r"C:\Users\Administrator\Desktop\AI-Career-App\frontend\app\my-jobs\[id]\applicants\page.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

target1 = """  status: string;
  applied_at: string;
};"""

replace1 = """  status: string;
  applied_at: string;
  match_score?: number;
  match_level?: string;
  matched_skills?: string[];
  missing_skills?: string[];
};"""

target2 = """                <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">"""

replace2 = """                {applicant.match_score !== undefined && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        applicant.match_score >= 70
                          ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
                          : applicant.match_score >= 45
                          ? "border border-amber-300 bg-amber-50 text-amber-800"
                          : "border border-slate-300 bg-slate-100 text-slate-700"
                      }`}
                    >
                      🎯 {applicant.match_score}% Match • {applicant.match_level || "Fit"}
                    </span>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">"""

target3 = """                <p className="mt-3 text-xs text-slate-400">
                  Applied {formatDate(applicant.applied_at)}
                </p>"""

replace3 = """                {applicant.matched_skills && applicant.matched_skills.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Matched Skills:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {applicant.matched_skills.map((s, idx) => (
                        <span
                          key={idx}
                          className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                        >
                          ✓ {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {applicant.missing_skills && applicant.missing_skills.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Skills to build:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {applicant.missing_skills.map((s, idx) => (
                        <span
                          key={idx}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-600"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs text-slate-400">
                  Applied {formatDate(applicant.applied_at)}
                </p>"""

if target1 in text and target2 in text and target3 in text:
    text = text.replace(target1, replace1, 1)
    text = text.replace(target2, replace2, 1)
    text = text.replace(target3, replace3, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("APPLICANT_MATCH_UI_ADDED")
else:
    print("TARGET_NOT_MATCHED")
