"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { 
  FileCode2, Sparkles, Cpu, Layers, GitBranch, Box, ShieldAlert, Bot, ArrowRight, 
  CheckCircle2, AlertTriangle, Zap, Code2, Lock, Flame, Server, RefreshCw, FileText,
  Play, Pause, ChevronLeft, ChevronRight, ShieldCheck, Terminal
} from "lucide-react";

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    {
      id: "risk-posture",
      badge: "IaC RISK POSTURE",
      title: "Checkmarx One IaC Risk & Fixability",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#f59e0b" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981" }} />
              <span style={{ fontSize: 11, fontWeight: 800, color: "#cbd5e1", marginLeft: 6, letterSpacing: "0.05em" }}>
                IaC SECURITY POSTURE
              </span>
            </div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#10b981", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              PRE-DEPLOY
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
              <span style={{ color: "#f43f5e" }}>24 Open S3</span>
              <span style={{ color: "#ff6b00" }}>38 Ingress 0.0.0.0/0</span>
              <span style={{ color: "#94a3b8" }}>12 IAM Wildcards</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 12 }}>
            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8 }}>
                Misconfigurations by Resource
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", height: 85, padding: "0 6px" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f43f5e" }}>24</div>
                  <div style={{ width: 14, height: 60, background: "#f43f5e", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>STORAGE</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#ff6b00" }}>38</div>
                  <div style={{ width: 14, height: 75, background: "#ff6b00", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>NETWORK</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f59e0b" }}>12</div>
                  <div style={{ width: 14, height: 40, background: "#f59e0b", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>IAM</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#00f0ff" }}>18</div>
                  <div style={{ width: 14, height: 48, background: "#00f0ff", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>K8S</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#8b5cf6" }}>9</div>
                  <div style={{ width: 14, height: 26, background: "#8b5cf6", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>LOGGING</div>
                </div>
              </div>
            </div>

            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase" }}>HCL Fixability</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{
                  width: 75,
                  height: 75,
                  borderRadius: "50%",
                  border: "6px solid #ff6b00",
                  borderTopColor: "#f43f5e",
                  borderRightColor: "#10b981",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff" }}>1,040</div>
                  <div style={{ fontSize: 7.5, color: "var(--muted)" }}>POLICIES</div>
                </div>
              </div>
              <div style={{ fontSize: 9, display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ color: "#cbd5e1" }}>&bull; Requires refactor: <span style={{ color: "#f43f5e" }}>18%</span></div>
                <div style={{ color: "#cbd5e1" }}>&bull; 1-Click HCL Auto-Fix: <span style={{ color: "#10b981" }}>82%</span></div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: "hcl-autofix",
      badge: "1-CLICK HCL AUTO-FIX",
      title: "Terraform AST Diff & Remediation PR",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#f8fafc" }}>s3.tf &middot; Block Public Access</div>
            <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(16, 185, 129, 0.2)", color: "#10b981" }}>
              AUTO-PR READY
            </span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#f8fafc",
            lineHeight: 1.4,
            marginBottom: 8
          }}>
{`+ resource "aws_s3_bucket_public_access_block" "block" {
+   bucket = aws_s3_bucket.data.id
+   block_public_acls       = true
+   block_public_policy     = true
+   ignore_public_acls      = true
+   restrict_public_buckets = true
+ }`}
          </pre>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 10, color: "#10b981" }}>&check; Passes CIS AWS Foundation Benchmark v2.0</div>
            <button style={{ background: "linear-gradient(135deg, #10b981, #00f0ff)", border: "none", color: "#070414", fontSize: 10.5, fontWeight: 900, padding: "4px 10px", borderRadius: 4 }}>
              Merge to Main
            </button>
          </div>
        </div>
      )
    },
    {
      id: "drift-inspector",
      badge: "LIVE DRIFT INSPECTOR",
      title: "Terraform State vs. Live Cloud Divergence",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#ff6b00" }}>Live Infrastructure Drift</div>
            <span style={{ fontSize: 10, color: "#f43f5e", fontWeight: 800, background: "rgba(244, 63, 94, 0.15)", padding: "2px 6px", borderRadius: 4 }}>
              Manual Console Change Detected
            </span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(255, 107, 0, 0.3)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#ffffff" }}>
              aws_security_group.web_sg &middot; <span style={{ color: "#ff6b00" }}>Port 22 SSH Opened</span>
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              State expects: 10.0.0.0/16 &rarr; Live AWS has: 0.0.0.0/0 (modified via AWS Console by user 'dev-admin').
            </div>
          </div>
        </div>
      )
    },
    {
      id: "helm-kustomize",
      badge: "K8S MANIFEST GUARD",
      title: "Kubernetes Helm & Kustomize Security",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#c4b5fd" }}>Helm Chart: charts/api-gateway</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#00f0ff" }}>POD SECURITY ADMISSION</span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(139, 92, 246, 0.3)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#ffffff" }}>
              SecurityContext: <span style={{ color: "#10b981" }}>readOnlyRootFilesystem: true</span>
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              Privileged container execution disabled and capabilities dropped (drop: [ALL]).
            </div>
          </div>
        </div>
      )
    },
    {
      id: "policy-as-code",
      badge: "OPA REGO ENGINE",
      title: "Open Policy Agent (OPA) Guardrails",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#00f0ff" }}>OPA Rego Policy: deny_unencrypted_ebs</div>
            <span style={{ fontSize: 10, color: "#10b981", fontWeight: 800 }}>ACTIVE ENFORCEMENT</span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(0, 240, 255, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#00f0ff",
            lineHeight: 1.4
          }}>
{`package terraform.security

deny[msg] {
  resource := input.resource_changes[_]
  resource.type == "aws_ebs_volume"
  not resource.change.after.encrypted
  msg := "EBS Volumes must be encrypted with KMS"
}`}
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
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "4px 14px", borderRadius: 50, background: "rgba(255, 107, 0, 0.15)", border: "1px solid rgba(255, 107, 0, 0.4)", marginBottom: 18 }}>
              <Sparkles size={13} color="#00f0ff" />
              <span style={{ fontSize: 11.5, fontWeight: 800, color: "#fed7aa", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                THE AGENTIC INFRASTRUCTURE PLATFORM
              </span>
            </div>

            <h1 style={{ fontSize: "clamp(34px, 4.2vw, 56px)", fontWeight: 900, lineHeight: 1.08, letterSpacing: "-0.03em", marginBottom: 18, color: "#ffffff" }}>
              Engineers Write IaC. <br />
              <span style={{
                background: "linear-gradient(135deg, #ff6b00 0%, #a855f7 50%, #00f0ff 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent"
              }}>
                AXIOM IaC Secures Clouds.
              </span>
            </h1>

            <p style={{ fontSize: 16, color: "#94a3b8", lineHeight: 1.6, marginBottom: 28, maxWidth: 580 }}>
              The Agentic Infrastructure as Code Platform combining Terraform/OpenTofu static AST scanning, 1-click HCL auto-fixes, and live cloud drift detection across AWS, Azure, GCP, and Kubernetes.
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <Link
                href="/hcl-autofix"
                style={{
                  background: "linear-gradient(135deg, #ff6b00 0%, #8b5cf6 100%)",
                  color: "#ffffff",
                  padding: "13px 26px",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 800,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: "0 0 25px rgba(255, 107, 0, 0.4)"
                }}
              >
                <span>Launch 1-Click HCL Fixer</span>
                <ArrowRight size={15} />
              </Link>

              <Link
                href="/drift-inspector"
                style={{
                  background: "rgba(14, 8, 38, 0.8)",
                  color: "#00f0ff",
                  border: "1px solid rgba(0, 240, 255, 0.4)",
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
                <span>Inspect Cloud Drift</span>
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
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>1-Click HCL Auto-Fixes</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#10b981", marginTop: 4 }}>82% Auto-Fixed</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Zero manual Terraform editing</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Cloud Drift Resolution</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#ff6b00", marginTop: 4 }}>&lt; 1.2s Sync</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>AWS, Azure &amp; GCP Drift</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>OPA Rego Policies</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#00f0ff", marginTop: 4 }}>1,040 Guardrails</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>CIS, SOC 2, HIPAA, PCI-DSS</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>CI/CD Pipeline Speed</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#8b5cf6", marginTop: 4 }}>420ms / 50k HCL</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Sub-second pre-commit check</div>
          </div>
        </div>
      </section>

      {/* 6 Flagship Studios Catalog */}
      <section style={{ maxWidth: 1360, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: "#f8fafc" }}>Flagship IaC Security Studios</h2>
          <p style={{ fontSize: 13.5, color: "#94a3b8" }}>Enterprise Terraform, OpenTofu, and Cloud Policy governance inspired by Checkmarx One &amp; Black Duck Polaris.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
          <Link href="/hcl-autofix" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(16, 185, 129, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(16, 185, 129, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Zap size={20} color="#10b981" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(16, 185, 129, 0.2)", color: "#10b981" }}>1-CLICK PR</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>1-Click HCL Auto-Fixer</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Automated AST-verified Terraform and OpenTofu HCL code patches ready to merge into GitHub.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Generate HCL Patches</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/drift-inspector" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(255, 107, 0, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(255, 107, 0, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <RefreshCw size={20} color="#ff6b00" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(255, 107, 0, 0.2)", color: "#ff6b00" }}>DRIFT ENGINE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>IaC Live Cloud Drift Inspector</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Detect out-of-band console mutations and security group openings diverged from Terraform state.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Inspect Cloud Drift</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/policy-as-code" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(0, 240, 255, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(0, 240, 255, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Terminal size={20} color="#00f0ff" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(0, 240, 255, 0.2)", color: "#00f0ff" }}>OPA REGO</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Policy as Code Workbench</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Write and simulate Open Policy Agent (OPA) Rego guardrails across multi-cloud infrastructure.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Configure OPA Policies</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/helm-kustomize" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Box size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>KUBERNETES</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Helm &amp; Kustomize Guard</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Verify Pod Security Standards (PSS/PSA), network policies, and RBAC bindings in Helm templates.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Scan Helm Charts</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/multi-cloud-matrix" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(244, 63, 94, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(244, 63, 94, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShieldCheck size={20} color="#f43f5e" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(244, 63, 94, 0.2)", color: "#f43f5e" }}>COMPLIANCE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Multi-Cloud Matrix</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Audit AWS Well-Architected, Azure CIS v2.0, and GCP Security Command Center compliance.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>View Compliance Grid</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/scan" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <FileCode2 size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>INTERACTIVE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Live IaC Template Scanner</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Paste Terraform .tf, CloudFormation YAML, or ARM templates for instant misconfiguration triage.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Start IaC Scan</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
