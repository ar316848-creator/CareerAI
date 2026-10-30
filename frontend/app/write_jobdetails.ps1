$content = @'
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_URL = "http://127.0.0.1:8000";

type Job = {
  id: number;
  title: string;
  company: string;
  location: string;
  job_type: string;
  salary: string;
  description: string;
  required_skills: string;
  education_requirement: string;
};

type MatchResult = {
  match_percentage?: number | string;
  percentage?: number | string;
  match_score?: number | string;
  reason?: string;
  matched_skills?: string[];
  skills_to_improve?: string[];
};

export default function JobDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const jobId = params.id;

  const [job, setJob] = useState<Job | null>(null);
  const [match, setMatch] = useState<MatchResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const [isSaved, setIsSaved] = useState(false);
  const [savingJob, setSavingJob] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (!jobId) return;

    async function loadJob() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/jobs/${jobId}`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load job");
        }

        const data = await response.json();

        console.log("JOB DATA:", data);

        setJob(data);
      } catch (err) {
        console.error(err);
        setError("Unable to load this job.");
      } finally {
        setLoading(false);
      }
    }

    loadJob();
  }, [jobId]);

  async function checkJobMatch() {
    try {
      setChecking(true);
      setError("");

      const token = localStorage.getItem("careerai_token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API_URL}/jobs/${jobId}/match`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const text = await response.text();

        console.error("MATCH ERROR:", text);

        throw new Error("Match request failed");
      }

      const data = await response.json();

      console.log("MATCH DATA:", data);

      setMatch(data);
    } catch (err) {
      console.error(err);
      setError("Could not calculate your job match.");
    } finally {
      setChecking(false);
    }
  }

  async function toggleSaveJob() {
    const token = localStorage.getItem("careerai_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setSavingJob(true);
    setSaveMessage("");

    try {
      const method = isSaved ? "DELETE" : "POST";

      const response = await fetch(
        `${API_URL}/jobs/${jobId}/save`,
        {
          method,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Save request failed");
      }

      setIsSaved(!isSaved);
      setSaveMessage(
        isSaved ? "Removed from saved jobs." : "Job saved!"
      );
    } catch (err) {
      console.error(err);
      setSaveMessage("Could not update saved status.");
    } finally {
      setSavingJob(false);
    }
  }

  function getSkills(skills: string | undefined) {
    if (!skills) return [];

    try {
      if (skills.trim().startsWith("[")) {
        const parsed = JSON.parse(skills);

        if (Array.isArray(parsed)) {
          return parsed.map(String).filter(Boolean);
        }
      }
    } catch {
      // If it is not valid JSON, use comma-separated format below.
    }

    return skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
  }

  function getMatchPercentage() {
    if (!match) return 0;

    const value =
      match.match_percentage ??
      match.percentage ??
      match.match_score ??
      0;

    const number = Number(value);

    if (Number.isNaN(number)) {
      return 0;
    }

    return Math.round(number);
  }

  if (loading) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <div style={styles.loadingCard}>
            <p style={styles.loadingText}>Loading job...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error && !job) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <button
            onClick={() => router.back()}
            style={styles.backButton}
          >
            ← Back to Jobs
          </button>

          <div style={styles.errorCard}>
            <h2 style={styles.errorTitle}>{error}</h2>
          </div>
        </div>
      </main>
    );
  }

  if (!job) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <div style={styles.errorCard}>
            <h2 style={styles.errorTitle}>Job not found</h2>
          </div>
        </div>
      </main>
    );
  }

  const requiredSkills = getSkills(job.required_skills);
  const matchPercentage = getMatchPercentage();

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        {/* BACK BUTTON */}

        <button
          onClick={() => router.back()}
          style={styles.backButton}
        >
          ← Back to Jobs
        </button>

        {/* JOB CARD */}

        <div style={styles.card}>
          <div style={styles.jobHeader}>
            <div>
              <p style={styles.type}>{job.job_type}</p>

              <h1 style={styles.title}>{job.title}</h1>

              <h3 style={styles.company}>{job.company}</h3>
            </div>

            <button
              onClick={toggleSaveJob}
              disabled={savingJob}
              style={{
                ...styles.saveButton,
                ...(isSaved ? styles.saveButtonActive : {}),
              }}
            >
              {isSaved ? "★ Saved" : "☆ Save Job"}
            </button>
          </div>

          {saveMessage && (
            <p style={styles.saveMessage}>{saveMessage}</p>
          )}

          {/* JOB INFORMATION */}

          <div style={styles.info}>
            <div style={styles.infoBox}>
              <span style={styles.infoLabel}>Location</span>

              <span style={styles.infoValue}>
                📍 {job.location || "Not specified"}
              </span>
            </div>

            <div style={styles.infoBox}>
              <span style={styles.infoLabel}>Job Type</span>

              <span style={styles.infoValue}>
                💼 {job.job_type || "Not specified"}
              </span>
            </div>

            <div style={styles.infoBox}>
              <span style={styles.infoLabel}>Salary</span>

              <span style={styles.infoValue}>
                💰 {job.salary || "Not specified"}
              </span>
            </div>
          </div>

          <div style={styles.divider}></div>

          {/* DESCRIPTION */}

          <h2 style={styles.sectionTitle}>Job Description</h2>

          <p style={styles.description}>
            {job.description || "No description provided."}
          </p>

          {/* REQUIRED SKILLS */}

          <h2 style={styles.sectionTitle}>Required Skills</h2>

          {requiredSkills.length > 0 ? (
            <div style={styles.skills}>
              {requiredSkills.map((skill, index) => (
                <span key={index} style={styles.skill}>
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p style={styles.mutedText}>
              No specific skills listed.
            </p>
          )}

          {/* EDUCATION */}

          <h2 style={styles.sectionTitle}>
            Education Requirement
          </h2>

          <p style={styles.education}>
            {job.education_requirement || "Not specified"}
          </p>
        </div>

        {/* CAREERAI MATCH CARD */}

        <div style={styles.matchCard}>
          <div style={styles.matchHeader}>
            <p style={styles.matchEyebrow}>
              CAREERAI JOB MATCHING
            </p>

            <h2 style={styles.matchTitle}>
              See how well this job fits you.
            </h2>

            <p style={styles.matchDescription}>
              CareerAI will compare this job with your
              profile, skills, education and CV.
            </p>
          </div>

          {/* MATCH BUTTON */}

          <button
            onClick={checkJobMatch}
            disabled={checking}
            style={{
              ...styles.matchButton,
              ...(checking ? styles.matchButtonDisabled : {}),
            }}
          >
            {checking
              ? "Checking Your Match..."
              : "Check My Job Match"}
          </button>

          {/* ERROR */}

          {error && (
            <div style={styles.matchError}>
              {error}
            </div>
          )}

          {/* MATCH RESULT */}

          {match && (
            <div style={styles.result}>
              <div style={styles.resultDivider}></div>

              <p style={styles.resultLabel}>
                YOUR CAREERAI MATCH
              </p>

              <div style={styles.scoreRow}>
                <div style={styles.percentage}>
                  {matchPercentage}%
                </div>

                <div style={styles.scoreText}>
                  {matchPercentage >= 80
                    ? "Excellent Match"
                    : matchPercentage >= 60
                    ? "Good Match"
                    : matchPercentage >= 40
                    ? "Partial Match"
                    : "Low Match"}
                </div>
              </div>

              {/* SCORE BAR */}

              <div style={styles.progressBackground}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${Math.min(
                      Math.max(matchPercentage, 0),
                      100
                    )}%`,
                  }}
                ></div>
              </div>

              {/* WHY THIS MATCH */}

              <h3 style={styles.resultHeading}>
                Why this match?
              </h3>

              <p style={styles.reason}>
                {match.reason ||
                  "CareerAI could not provide a detailed explanation for this match."}
              </p>

              {/* MATCHED SKILLS */}

              {match.matched_skills &&
                match.matched_skills.length > 0 && (
                  <div style={styles.skillSection}>
                    <h3 style={styles.resultHeading}>
                      Matched Skills
                    </h3>

                    <div style={styles.skills}>
                      {match.matched_skills.map(
                        (skill, index) => (
                          <span
                            key={index}
                            style={styles.matchedSkill}
                          >
                            ✓ {skill}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}

              {/* SKILLS TO IMPROVE */}

              {match.skills_to_improve &&
                match.skills_to_improve.length > 0 && (
                  <div style={styles.skillSection}>
                    <h3 style={styles.resultHeading}>
                      Skills to Improve
                    </h3>

                    <div style={styles.skills}>
                      {match.skills_to_improve.map(
                        (skill, index) => (
                          <span
                            key={index}
                            style={styles.improveSkill}
                          >
                            + {skill}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/* =========================================================
   STYLES
========================================================= */

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#0a0a0a",
    color: "#ffffff",
  },

  container: {
    maxWidth: "920px",
    margin: "0 auto",
    padding: "40px 20px 80px",
    fontFamily:
      "Arial, Helvetica, sans-serif",
  },

  loadingCard: {
    background: "#151515",
    border: "1px solid #333333",
    borderRadius: "16px",
    padding: "40px",
  },

  loadingText: {
    color: "#ffffff",
    fontSize: "16px",
  },

  backButton: {
    border: "none",
    background: "transparent",
    color: "#ffffff",
    cursor: "pointer",
    fontSize: "16px",
    marginBottom: "25px",
    padding: "8px 0",
  },

  card: {
    background: "#111111",
    border: "1px solid #444444",
    borderRadius: "16px",
    padding: "30px",
    marginBottom: "25px",
    boxShadow:
      "0 10px 30px rgba(0, 0, 0, 0.25)",
  },

  jobHeader: {
    marginBottom: "10px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "15px",
    flexWrap: "wrap",
  },

  saveButton: {
    border: "1px solid #444444",
    background: "transparent",
    color: "#ffffff",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    padding: "10px 18px",
    borderRadius: "10px",
    whiteSpace: "nowrap",
  },

  saveButtonActive: {
    background: "#ffffff",
    color: "#111111",
    border: "1px solid #ffffff",
  },

  saveMessage: {
    color: "#9ca3af",
    fontSize: "13px",
    margin: "0 0 15px",
  },

  type: {
    display: "inline-block",
    color: "#111111",
    background: "#ffffff",
    fontWeight: "700",
    fontSize: "13px",
    padding: "7px 12px",
    borderRadius: "20px",
    margin: "0 0 15px",
    textTransform: "uppercase",
  },

  title: {
    color: "#ffffff",
    fontSize: "36px",
    lineHeight: "1.2",
    margin: "0 0 10px",
  },

  company: {
    color: "#bbbbbb",
    fontSize: "18px",
    margin: "0",
    fontWeight: "500",
  },

  info: {
    display: "grid",
    gridTemplateColumns:
      "repeat(3, minmax(0, 1fr))",
    gap: "15px",
    margin: "25px 0",
  },

  infoBox: {
    background: "#191919",
    border: "1px solid #333333",
    borderRadius: "12px",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  infoLabel: {
    color: "#888888",
    fontSize: "13px",
    fontWeight: "600",
    textTransform: "uppercase",
  },

  infoValue: {
    color: "#ffffff",
    fontSize: "15px",
    lineHeight: "1.4",
  },

  divider: {
    height: "1px",
    background: "#3a3a3a",
    margin: "30px 0",
  },

  sectionTitle: {
    color: "#ffffff",
    fontSize: "22px",
    margin: "25px 0 14px",
  },

  description: {
    color: "#dddddd",
    lineHeight: "1.8",
    fontSize: "16px",
    whiteSpace: "pre-wrap",
    margin: "0 0 25px",
  },

  skills: {
    display: "flex",
    flexWrap: "wrap",
    gap: "9px",
    marginBottom: "25px",
  },

  skill: {
    display: "inline-flex",
    alignItems: "center",
    background: "#eeeeee",
    color: "#111111",
    padding: "9px 13px",
    borderRadius: "20px",
    fontSize: "14px",
    fontWeight: "600",
  },

  matchedSkill: {
    display: "inline-flex",
    alignItems: "center",
    background: "#e8f7ed",
    color: "#126b35",
    border: "1px solid #b8e5c7",
    padding: "9px 13px",
    borderRadius: "20px",
    fontSize: "14px",
    fontWeight: "600",
  },

  improveSkill: {
    display: "inline-flex",
    alignItems: "center",
    background: "#fff3cd",
    color: "#6b4e00",
    border: "1px solid #ead28a",
    padding: "9px 13px",
    borderRadius: "20px",
    fontSize: "14px",
    fontWeight: "600",
  },

  education: {
    color: "#ffffff",
    background: "#191919",
    border: "1px solid #333333",
    borderRadius: "10px",
    padding: "14px 16px",
    fontWeight: "600",
    margin: "0",
  },

  mutedText: {
    color: "#888888",
    marginBottom: "25px",
  },

  matchCard: {
    background: "#111111",
    border: "1px solid #444444",
    borderRadius: "16px",
    padding: "30px",
    boxShadow:
      "0 10px 30px rgba(0, 0, 0, 0.25)",
  },

  matchHeader: {
    marginBottom: "20px",
  },

  matchEyebrow: {
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: "700",
    letterSpacing: "0.5px",
    margin: "0 0 8px",
  },

  matchTitle: {
    color: "#ffffff",
    fontSize: "22px",
    margin: "0 0 8px",
  },

  matchDescription: {
    color: "#888888",
    fontSize: "15px",
    lineHeight: "1.6",
    margin: "0",
  },

  matchButton: {
    width: "100%",
    padding: "16px",
    border: "none",
    borderRadius: "10px",
    background: "#ffffff",
    color: "#111111",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
    marginTop: "15px",
    transition: "all 0.2s ease",
  },

  matchButtonDisabled: {
    opacity: 0.6,
    cursor: "not-allowed",
  },

  matchError: {
    color: "#ff6b6b",
    background: "#2a1515",
    border: "1px solid #5c2828",
    borderRadius: "10px",
    padding: "12px 14px",
    marginTop: "15px",
  },

  result: {
    marginTop: "30px",
  },

  resultDivider: {
    height: "1px",
    background: "#3a3a3a",
    marginBottom: "25px",
  },

  resultLabel: {
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "700",
    margin: "0 0 10px",
  },

  scoreRow: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },

  percentage: {
    color: "#ffffff",
    fontSize: "64px",
    lineHeight: "1",
    fontWeight: "800",
    margin: "10px 0 15px",
  },

  scoreText: {
    color: "#bbbbbb",
    fontSize: "18px",
    fontWeight: "600",
  },

  progressBackground: {
    width: "100%",
    height: "10px",
    background: "#2b2b2b",
    borderRadius: "10px",
    overflow: "hidden",
    margin: "5px 0 30px",
  },

  progressFill: {
    height: "100%",
    background: "#ffffff",
    borderRadius: "10px",
    transition: "width 0.5s ease",
  },

  resultHeading: {
    color: "#ffffff",
    fontSize: "18px",
    margin: "25px 0 10px",
  },

  reason: {
    color: "#dddddd",
    lineHeight: "1.7",
    fontSize: "15px",
    margin: "0",
  },

  skillSection: {
    marginTop: "10px",
  },

  errorCard: {
    background: "#151515",
    border: "1px solid #5c2828",
    borderRadius: "16px",
    padding: "30px",
  },

  errorTitle: {
    color: "#ff6b6b",
    margin: "0",
  },
};
'@
Set-Content -Path page.tsx -Value $content -Encoding utf8
Write-Host 'DONE WRITING JOB DETAILS PAGE.TSX'
