"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { 
  Key, Sparkles, Cpu, Layers, GitBranch, Box, ShieldAlert, Bot, ArrowRight, 
  CheckCircle2, AlertTriangle, Zap, Code2, Lock, Flame, Server, RefreshCw, FileText,
  Play, Pause, ChevronLeft, ChevronRight, ShieldCheck, Terminal
} from "lucide-react";

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    {
      id: "risk-posture",
      badge: "SECRETS RISK POSTURE",
      title: "Checkmarx One Secrets Risk & Fixability",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#f59e0b" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981" }} />
              <span style={{ fontSize: 11, fontWeight: 800, color: "#cbd5e1", marginLeft: 6, letterSpacing: "0.05em" }}>
                SECRETS RISK POSTURE
              </span>
            </div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#10b981", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              LIVE MONITORING
            </span>
          </div>

          <div style={{
            background: "rgba(21, 13, 56, 0.9)",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: 8,
            padding: "6px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16
          }}>
            <div style={{
              background: "linear-gradient(135deg, #8b5cf6, #ec4899)",
              color: "#ffffff",
              padding: "2px 8px",
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 900
            }}>
              TACKLE TODAY &rarr;
            </div>
            <div style={{ display: "flex", gap: 10, fontSize: 10.5, fontWeight: 800 }}>
              <span style={{ color: "#f43f5e" }}>18 Active Leaks</span>
              <span style={{ color: "#ff6b00" }}>32 Revoked</span>
              <span style={{ color: "#94a3b8" }}>5 Canary Traps</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 12 }}>
            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8 }}>
                Leaked Credentials By Cloud
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", height: 85, padding: "0 6px" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f43f5e" }}>8</div>
                  <div style={{ width: 14, height: 60, background: "#f43f5e", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>AWS</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#ff6b00" }}>6</div>
                  <div style={{ width: 14, height: 48, background: "#ff6b00", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>AZURE</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f59e0b" }}>5</div>
                  <div style={{ width: 14, height: 40, background: "#f59e0b", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>OPENAI</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#00f0ff" }}>4</div>
                  <div style={{ width: 14, height: 32, background: "#00f0ff", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>GITHUB</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#8b5cf6" }}>2</div>
                  <div style={{ width: 14, height: 20, background: "#8b5cf6", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>STRIPE</div>
                </div>
              </div>
            </div>

            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase" }}>Revocation Rate</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{
                  width: 75,
                  height: 75,
                  borderRadius: "50%",
                  border: "6px solid #00f0ff",
                  borderTopColor: "#f43f5e",
                  borderRightColor: "#10b981",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff" }}>840</div>
                  <div style={{ fontSize: 7.5, color: "var(--muted)" }}>ROTATED</div>
                </div>
              </div>
              <div style={{ fontSize: 9, display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ color: "#cbd5e1" }}>&bull; Auto-Revoked &lt; 500ms: <span style={{ color: "#10b981" }}>94%</span></div>
                <div style={{ color: "#cbd5e1" }}>&bull; Requires rotation: <span style={{ color: "#f43f5e" }}>6%</span></div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: "git-history",
      badge: "DEEP GIT TRAVERSAL",
      title: "Historical Git Commit & Reflog Recovery",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#00f0ff" }}>Reflog Ancestry Scanner</div>
            <span style={{ fontSize: 10, color: "#f43f5e", fontWeight: 800, background: "rgba(244, 63, 94, 0.15)", padding: "2px 6px", borderRadius: 4 }}>
              Secret Found in Deleted Commit
            </span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(244, 63, 94, 0.3)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, fontWeight: 800 }}>
              <span style={{ color: "#ffffff", fontFamily: "monospace" }}>commit b49f01 (orphaned branch)</span>
              <span style={{ color: "#f43f5e" }}>Entropy: 5.82</span>
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              AWS Secret Access Key leaked in historical commit 6 months ago before git push --force.
            </div>
          </div>
        </div>
      )
    },
    {
      id: "key-revocation",
      badge: "AUTO-KILL REVOCATION",
      title: "1-Click Direct Cloud Provider Revocation",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#10b981" }}>AWS IAM User: deploy-bot-prod</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#c4b5fd" }}>AUTO-REVOKED</span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#00f0ff",
            lineHeight: 1.4,
            marginBottom: 8
          }}>
{`POST /v1/revocations
{
  "provider": "AWS_IAM",
  "access_key_id": "AKIAIOSFODNN7EXAMPLE",
  "action": "DEACTIVATE_AND_ROTATE",
  "status": "REVOKED_IN_380MS"
}`}
          </pre>
        </div>
      )
    },
    {
      id: "honeytokens",
      badge: "HONEYTOKEN TRAP",
      title: "Decoy API Keys & Active Deception Grid",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#f8fafc" }}>Canary Trap: config/aws_staging.env</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#00f0ff" }}>ARMED &amp; LISTENING</span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(0, 240, 255, 0.3)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#ffffff" }}>
              Decoy Key: <span style={{ color: "#ff6b00", fontFamily: "monospace" }}>ak_canary_99281a8b</span>
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              Any unauthorized curl request invoking this key sends instant GPS coordinates &amp; IP telemetry to SOC Slack channel.
            </div>
          </div>
        </div>
      )
    },
    {
      id: "pre-commit",
      badge: "PRE-COMMIT GATE",
      title: "Pre-Commit Sentinel & Cursor MCP Hook",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#c4b5fd" }}>Git Hook: .husky/pre-commit</div>
            <span style={{ fontSize: 10, color: "#10b981", fontWeight: 800 }}>BLOCKING LEAKS</span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#f43f5e",
            lineHeight: 1.4
          }}>
{`[FATAL] Commit Aborted: OpenAI Secret Key detected (sk-proj-992...)
Run 'axiom-secrets vault --inject' to store in Doppler/AWS Secrets.`}
          </pre>
        </div>
      )
    }
  ];

  // Auto-advance carousel every 5 seconds unless paused
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  return (
    <div style={{ minHeight: "100vh", paddingBottom: 80 }}>
      {/* Hero Section with Dynamic Feature Carousel */}
      <section style={{ position: "relative", overflow: "hidden", padding: "60px 20px 60px 20px" }}>
        <div style={{ maxWidth: 1360, margin: "0 auto", display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 36, alignItems: "center" }}>
          
          {/* Left Column: Headlines & CTAs */}
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "4px 14px", borderRadius: 50, background: "rgba(0, 240, 255, 0.15)", border: "1px solid rgba(0, 240, 255, 0.4)", marginBottom: 18 }}>
              <Sparkles size={13} color="#00f0ff" />
              <span style={{ fontSize: 11.5, fontWeight: 800, color: "#00f0ff", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                ZERO-LEAK SECRETS PLATFORM
              </span>
            </div>

            <h1 style={{ fontSize: "clamp(34px, 4.2vw, 56px)", fontWeight: 900, lineHeight: 1.08, letterSpacing: "-0.03em", marginBottom: 18, color: "#ffffff" }}>
              Developers Write Code. <br />
              <span style={{
                background: "linear-gradient(135deg, #00f0ff 0%, #a855f7 50%, #ff6b00 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent"
              }}>
                AXIOM Secrets Guards Keys.
              </span>
            </h1>

            <p style={{ fontSize: 16, color: "#94a3b8", lineHeight: 1.6, marginBottom: 28, maxWidth: 580 }}>
              The Agentic Secrets Security Platform combining deep Git reflog history traversal, automated cloud provider key revocation, and active deception honeytokens across every repository.
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <Link
                href="/git-history"
                style={{
                  background: "linear-gradient(135deg, #8b5cf6 0%, #00f0ff 100%)",
                  color: "#070414",
                  padding: "13px 26px",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 900,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: "0 0 25px rgba(0, 240, 255, 0.4)"
                }}
              >
                <span>Launch Git History Scanner</span>
                <ArrowRight size={15} />
              </Link>

              <Link
                href="/honeytokens"
                style={{
                  background: "rgba(14, 8, 38, 0.8)",
                  color: "#f8fafc",
                  border: "1px solid rgba(139, 92, 246, 0.4)",
                  padding: "13px 24px",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 800,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 8
                }}
              >
                <Lock size={16} color="#ff6b00" />
                <span>Deploy Honeytokens</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Dynamic Auto-Advancing Feature Carousel */}
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            style={{
              background: "rgba(14, 8, 38, 0.92)",
              border: "1px solid rgba(139, 92, 246, 0.35)",
              borderRadius: 20,
              padding: 24,
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.6), 0 0 35px rgba(139, 92, 246, 0.15)",
              backdropFilter: "blur(20px)",
              minHeight: 330,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between"
            }}
          >
            {/* Top Slide Tab Bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => setCurrentSlide(idx)}
                    style={{
                      background: currentSlide === idx ? "rgba(139, 92, 246, 0.3)" : "rgba(21, 13, 56, 0.5)",
                      border: currentSlide === idx ? "1px solid #8b5cf6" : "1px solid rgba(139, 92, 246, 0.15)",
                      color: currentSlide === idx ? "#00f0ff" : "#94a3b8",
                      padding: "3px 8px",
                      borderRadius: 4,
                      fontSize: 10,
                      fontWeight: 800,
                      cursor: "pointer"
                    }}
                  >
                    {s.badge}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setIsPaused(!isPaused)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", display: "flex", alignItems: "center" }}
                title={isPaused ? "Resume Auto-Slide" : "Pause Auto-Slide"}
              >
                {isPaused ? <Play size={12} /> : <Pause size={12} />}
              </button>
            </div>

            {/* Slide Body */}
            <div style={{ minHeight: 200 }}>
              {slides[currentSlide].content}
            </div>

            {/* Carousel Pagination Dots & Nav Controls */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, paddingTop: 10, borderTop: "1px solid rgba(139, 92, 246, 0.2)" }}>
              <button
                onClick={() => setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1))}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 11 }}
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>

              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                {slides.map((_, idx) => (
                  <div
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    style={{
                      width: currentSlide === idx ? 20 : 6,
                      height: 6,
                      borderRadius: 3,
                      background: currentSlide === idx ? "#00f0ff" : "rgba(139, 92, 246, 0.4)",
                      cursor: "pointer",
                      transition: "all 0.3s ease"
                    }}
                  />
                ))}
              </div>

              <button
                onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 11 }}
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Bar */}
      <section style={{ maxWidth: 1360, margin: "0 auto 60px auto", padding: "0 20px" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          background: "rgba(14, 8, 38, 0.7)",
          border: "1px solid rgba(139, 92, 246, 0.3)",
          borderRadius: 16,
          padding: "20px 24px",
          backdropFilter: "blur(16px)"
        }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Mean Time to Revoke</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#10b981", marginTop: 4 }}>380 ms</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Instant Cloud API Webhooks</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Git Commits Scanned</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#00f0ff", marginTop: 4 }}>4.8M Commits</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Deep reflog &amp; deleted branches</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Honeytokens Armed</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#ff6b00", marginTop: 4 }}>1,200 Traps</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Active SOC Decoy Grid</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Entropy Accuracy</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#8b5cf6", marginTop: 4 }}>99.8% Precision</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Zero false alarms on mock test stubs</div>
          </div>
        </div>
      </section>

      {/* 6 Flagship Studios Catalog */}
      <section style={{ maxWidth: 1360, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: "#f8fafc" }}>Flagship Secrets Detection Studios</h2>
          <p style={{ fontSize: 13.5, color: "#94a3b8" }}>Enterprise credentials &amp; token protection inspired by Checkmarx One &amp; Black Duck Polaris.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
          <Link href="/git-history" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(0, 240, 255, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(0, 240, 255, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <GitBranch size={20} color="#00f0ff" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(0, 240, 255, 0.2)", color: "#00f0ff" }}>DEEP GIT</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Git History &amp; Reflog Scanner</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Traverse entire git commit ancestry, dangling stashes, and deleted branches for leaked keys.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Launch Git Traversal</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/key-revocation" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(244, 63, 94, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(244, 63, 94, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShieldAlert size={20} color="#f43f5e" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(244, 63, 94, 0.2)", color: "#f43f5e" }}>AUTO-REVOKE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Automated Key Revocation Engine</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Direct API integrations with AWS, GitHub, GCP, Stripe, and OpenAI to invalidate keys in &lt; 500ms.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Configure Auto-Revoke</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/honeytokens" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(255, 107, 0, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(255, 107, 0, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Lock size={20} color="#ff6b00" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(255, 107, 0, 0.2)", color: "#ff6b00" }}>DECEPTION</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Honeytoken &amp; Deception Grid</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Deploy active decoy API keys that trigger high-priority alerts with IP/GPS telemetry when accessed.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Deploy Canary Tokens</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/pre-commit-sentinel" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Terminal size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>CI/CD HOOK</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Pre-Commit Sentinel</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Sub-millisecond local hooks and GitHub Actions gatekeeper preventing unencrypted secrets from pushing.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Install Pre-Commit Hook</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/entropy-analyzer" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(16, 185, 129, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(16, 185, 129, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Zap size={20} color="#10b981" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(16, 185, 129, 0.2)", color: "#10b981" }}>SHANNON ML</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Shannon Entropy Analyzer</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Calculates Kolmogorov/Shannon entropy to distinguish genuine high-entropy keys from benign hashes.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Analyze String Entropy</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/scan" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Key size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>INTERACTIVE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Live Secrets Scanner</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Paste raw code or scan GitHub repositories across 300+ secret regex patterns and entropy rules.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Start Secrets Scan</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
