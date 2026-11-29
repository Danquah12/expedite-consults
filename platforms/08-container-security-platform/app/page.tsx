"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { 
  Box, Sparkles, Cpu, Layers, GitBranch, ShieldAlert, Bot, ArrowRight, 
  CheckCircle2, AlertTriangle, Zap, Code2, Lock, Flame, Server, RefreshCw, FileText,
  Play, Pause, ChevronLeft, ChevronRight, ShieldCheck, Terminal
} from "lucide-react";

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    {
      id: "risk-posture",
      badge: "CONTAINER RISK POSTURE",
      title: "Checkmarx One Container Posture",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#f59e0b" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981" }} />
              <span style={{ fontSize: 11, fontWeight: 800, color: "#cbd5e1", marginLeft: 6, letterSpacing: "0.05em" }}>
                CONTAINER POSTURE &middot; OCI IMAGES
              </span>
            </div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#10b981", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              REGISTRY SYNC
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
              <span style={{ color: "#f43f5e" }}>32 Base Image CVEs</span>
              <span style={{ color: "#ff6b00" }}>14 Leaked Layer Secrets</span>
              <span style={{ color: "#94a3b8" }}>8 Root Execution</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 12 }}>
            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8 }}>
                Vulnerabilities by Layer
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", height: 85, padding: "0 6px" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f43f5e" }}>32</div>
                  <div style={{ width: 14, height: 75, background: "#f43f5e", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>BASE</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#ff6b00" }}>18</div>
                  <div style={{ width: 14, height: 50, background: "#ff6b00", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>DEPS</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f59e0b" }}>14</div>
                  <div style={{ width: 14, height: 40, background: "#f59e0b", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>APP</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#00f0ff" }}>6</div>
                  <div style={{ width: 14, height: 22, background: "#00f0ff", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>CONFIG</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#8b5cf6" }}>3</div>
                  <div style={{ width: 14, height: 14, background: "#8b5cf6", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>SECRETS</div>
                </div>
              </div>
            </div>

            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase" }}>Base Image Fixability</div>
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
                  <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff" }}>1,120</div>
                  <div style={{ fontSize: 7.5, color: "var(--muted)" }}>IMAGES</div>
                </div>
              </div>
              <div style={{ fontSize: 9, display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ color: "#cbd5e1" }}>&bull; Distroless Compatible: <span style={{ color: "#10b981" }}>94%</span></div>
                <div style={{ color: "#cbd5e1" }}>&bull; Zero CVE Footprint: <span style={{ color: "#00f0ff" }}>Chainguard</span></div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: "layer-dissector",
      badge: "OCI LAYER DISSECTOR",
      title: "Layer-by-Layer RootFS Diff & Secrets Inspection",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#00f0ff" }}>Layer sha256:8892f1b &middot; ADD .env</div>
            <span style={{ fontSize: 10, color: "#f43f5e", fontWeight: 800 }}>SECRET CACHED IN LAYER</span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(244, 63, 94, 0.3)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#ffffff" }}>
              Deleted in Layer 4, but permanently persisted in OCI Layer 2 blob.
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              Discovered AWS Secret Key in historical Docker build layer cache.
            </div>
          </div>
        </div>
      )
    },
    {
      id: "distroless",
      badge: "DISTROLESS UPGRADER",
      title: "1-Click Chainguard Minimal Base Migration",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#10b981" }}>FROM node:18 &rarr; cgr.dev/chainguard/node</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#00f0ff" }}>0 CVEs GUARANTEED</span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#10b981",
            lineHeight: 1.4,
            marginBottom: 8
          }}>
{`- FROM node:18-alpine (48 CVEs / 174MB)
+ FROM cgr.dev/chainguard/node:latest (0 CVEs / 42MB)`}
          </pre>
        </div>
      )
    },
    {
      id: "registry-quarantine",
      badge: "REGISTRY QUARANTINE",
      title: "Automated Webhook Admission Gate",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#ff6b00" }}>ECR / GCR / Harbor Webhook Gate</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#f43f5e" }}>BLOCKED PUSH</span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(255, 107, 0, 0.3)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#ffffff" }}>
              Critical CVE-2024-6387 (RegreSSHion) detected. Tag: <span style={{ color: "#f43f5e" }}>prod:v2.1</span> quarantined.
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              Deployment halted before Kubernetes cluster sync.
            </div>
          </div>
        </div>
      )
    },
    {
      id: "sbom-attestation",
      badge: "COSIGN ATTESTATION",
      title: "SLSA Level 3 Provenance & Cosign Signatures",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#c4b5fd" }}>Cosign Cryptographic Signature</div>
            <span style={{ fontSize: 10, color: "#10b981", fontWeight: 800 }}>VERIFIED KEYLESS</span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#00f0ff",
            lineHeight: 1.4
          }}>
{`$ cosign verify --certificate-identity dev@axiom.sec \\
  cgr.dev/axiom/api:v4.2
Verified OK: Rekor transparency log entry #991048`}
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
                THE AGENTIC CONTAINER PLATFORM
              </span>
            </div>

            <h1 style={{ fontSize: "clamp(34px, 4.2vw, 56px)", fontWeight: 900, lineHeight: 1.08, letterSpacing: "-0.03em", marginBottom: 18, color: "#ffffff" }}>
              Teams Build Images. <br />
              <span style={{
                background: "linear-gradient(135deg, #00f0ff 0%, #8b5cf6 50%, #10b981 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent"
              }}>
                AXIOM Container Hardens Blobs.
              </span>
            </h1>

            <p style={{ fontSize: 16, color: "#94a3b8", lineHeight: 1.6, marginBottom: 28, maxWidth: 580 }}>
              The Agentic Container Security Platform combining OCI layer dissection, Chainguard distroless base migration, automated registry quarantine, and Cosign SLSA provenance.
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <Link
                href="/layer-dissector"
                style={{
                  background: "linear-gradient(135deg, #00f0ff 0%, #8b5cf6 100%)",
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
                <span>Launch Layer Dissector</span>
                <ArrowRight size={15} />
              </Link>

              <Link
                href="/base-image-upgrader"
                style={{
                  background: "rgba(14, 8, 38, 0.8)",
                  color: "#10b981",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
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
                <ShieldCheck size={16} />
                <span>Distroless Upgrades</span>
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
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>CVE Reduction via Distroless</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#10b981", marginTop: 4 }}>-98.4% CVEs</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Chainguard minimal images</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Images Scanned</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#00f0ff", marginTop: 4 }}>1,120 Images</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>ECR, GCR, DockerHub &amp; Harbor</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Layer Dissection Speed</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#ff6b00", marginTop: 4 }}>1.2s / 500MB</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Streaming OCI blob parser</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Cosign Attestations</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#8b5cf6", marginTop: 4 }}>SLSA Level 3</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Keyless Sigstore signatures</div>
          </div>
        </div>
      </section>

      {/* 6 Flagship Studios Catalog */}
      <section style={{ maxWidth: 1360, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: "#f8fafc" }}>Flagship Container Security Studios</h2>
          <p style={{ fontSize: 13.5, color: "#94a3b8" }}>Enterprise container hardening and supply chain provenance inspired by Checkmarx One &amp; Black Duck Polaris.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
          <Link href="/layer-dissector" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(0, 240, 255, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(0, 240, 255, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Box size={20} color="#00f0ff" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(0, 240, 255, 0.2)", color: "#00f0ff" }}>OCI BLOB</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>OCI Image Layer Dissector</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Inspect layer tarballs, rootfs mutations, and deleted secrets lingering in historical build cache.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Launch Layer Dissector</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/base-image-upgrader" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(16, 185, 129, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(16, 185, 129, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShieldCheck size={20} color="#10b981" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(16, 185, 129, 0.2)", color: "#10b981" }}>DISTROLESS</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Distroless Base Upgrader</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Migrate Debian/Alpine images to Chainguard minimal distroless bases with zero package CVEs.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Upgrade Base Images</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/registry-quarantine" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(244, 63, 94, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(244, 63, 94, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShieldAlert size={20} color="#f43f5e" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(244, 63, 94, 0.2)", color: "#f43f5e" }}>QUARANTINE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Registry Webhook Quarantine</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Halt deployments when newly pushed images fail CVSS threshold gates in AWS ECR and Harbor.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Configure Quarantine Gates</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/distroless-builder" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Zap size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>MULTI-STAGE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Multi-Stage Dockerfile Builder</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Generate hardened multi-stage Dockerfiles stripping build tools, compilers, and debug shells.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Build Hardened Dockerfile</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/sbom-attestation" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(255, 107, 0, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(255, 107, 0, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <FileText size={20} color="#ff6b00" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(255, 107, 0, 0.2)", color: "#ff6b00" }}>SLSA PROVENANCE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Cosign &amp; SBOM Attestation</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Sign images using Sigstore Fulcio/Rekor and attach certified CycloneDX/SPDX container SBOMs.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Verify Attestations</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/scan" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Box size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>INTERACTIVE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Live Container Scanner</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Scan public DockerHub images or connect private ECR/GCR registries for instant vulnerability triage.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Scan Container Image</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
