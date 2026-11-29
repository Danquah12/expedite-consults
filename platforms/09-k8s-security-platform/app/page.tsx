"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { 
  Server, Sparkles, Cpu, Layers, GitBranch, Box, ShieldAlert, Bot, ArrowRight, 
  CheckCircle2, AlertTriangle, Zap, Code2, Lock, Flame, RefreshCw, FileText,
  Play, Pause, ChevronLeft, ChevronRight, ShieldCheck, Terminal
} from "lucide-react";

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    {
      id: "risk-posture",
      badge: "K8S RISK POSTURE",
      title: "Checkmarx One Kubernetes Posture",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#f59e0b" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981" }} />
              <span style={{ fontSize: 11, fontWeight: 800, color: "#cbd5e1", marginLeft: 6, letterSpacing: "0.05em" }}>
                KUBERNETES CLUSTER POSTURE
              </span>
            </div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#10b981", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              EBPF KERNEL SYNC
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
              <span style={{ color: "#f43f5e" }}>6 Privileged Pods</span>
              <span style={{ color: "#ff6b00" }}>18 Wildcard RBAC</span>
              <span style={{ color: "#94a3b8" }}>12 Missing NetPol</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 12 }}>
            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8 }}>
                Issues by K8s Subsystem
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", height: 85, padding: "0 6px" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f43f5e" }}>6</div>
                  <div style={{ width: 14, height: 60, background: "#f43f5e", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>RUNTIME</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#ff6b00" }}>18</div>
                  <div style={{ width: 14, height: 75, background: "#ff6b00", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>RBAC</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#f59e0b" }}>12</div>
                  <div style={{ width: 14, height: 48, background: "#f59e0b", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>NETPOL</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#00f0ff" }}>8</div>
                  <div style={{ width: 14, height: 32, background: "#00f0ff", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>SECRETS</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "#8b5cf6" }}>4</div>
                  <div style={{ width: 14, height: 18, background: "#8b5cf6", borderRadius: "3px 3px 0 0" }} />
                  <div style={{ fontSize: 8.5, color: "var(--muted)", marginTop: 2 }}>ADMIT</div>
                </div>
              </div>
            </div>

            <div style={{ background: "rgba(7, 4, 20, 0.6)", padding: 10, borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.15)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase" }}>Cluster Hardening</div>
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
                  <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff" }}>480</div>
                  <div style={{ fontSize: 7.5, color: "var(--muted)" }}>WORKLOADS</div>
                </div>
              </div>
              <div style={{ fontSize: 9, display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ color: "#cbd5e1" }}>&bull; PSA Restricted: <span style={{ color: "#10b981" }}>91%</span></div>
                <div style={{ color: "#cbd5e1" }}>&bull; eBPF Guarded: <span style={{ color: "#00f0ff" }}>100% Nodes</span></div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: "ebpf-telemetry",
      badge: "EBPF TETRAGON",
      title: "Real-time Kernel Syscall Interception",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#f43f5e" }}>Kernel Syscall: sys_execve /bin/sh</div>
            <span style={{ fontSize: 10, color: "#10b981", fontWeight: 800 }}>CONTAINER ESCAPE BLOCKED</span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(0, 240, 255, 0.3)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#ffffff" }}>
              Tetragon eBPF Sensor intercepted unauthorized kernel namespace hop in pod <span style={{ color: "#00f0ff" }}>payment-gateway-69f</span>.
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              Process terminated automatically in &lt; 50 microseconds.
            </div>
          </div>
        </div>
      )
    },
    {
      id: "rbac-matrix",
      badge: "RBAC GRAPH",
      title: "Privilege Escalation & ClusterRole Graph",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#ff6b00" }}>ServiceAccount: deploy-operator</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#f43f5e" }}>CLUSTER-ADMIN ESCALATION</span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(255, 107, 0, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#f8fafc",
            lineHeight: 1.4,
            marginBottom: 8
          }}>
{`PATH: deploy-operator -> RoleBinding
  -> Secret 'default-token' (read)
  -> impersonate 'system:masters'`}
          </pre>
        </div>
      )
    },
    {
      id: "psa-admission",
      badge: "ADMISSION GATE",
      title: "Pod Security Admission & Kyverno Guard",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#c4b5fd" }}>Policy: pod-security.kubernetes.io/enforce: restricted</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#10b981" }}>ENFORCING</span>
          </div>

          <div style={{ background: "rgba(7, 4, 20, 0.7)", padding: 12, borderRadius: 8, border: "1px solid rgba(139, 92, 246, 0.3)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: "#ffffff" }}>
              Admission Webhook rejected Deployment: <span style={{ color: "#f43f5e" }}>allowPrivilegeEscalation: true</span>
            </div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
              Developers automatically notified with compliant YAML snippet.
            </div>
          </div>
        </div>
      )
    },
    {
      id: "network-policies",
      badge: "NETWORK POLICIES",
      title: "Cilium Micro-Segmentation & Zero Trust Mesh",
      content: (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#10b981" }}>CiliumNetworkPolicy: default-deny-all</div>
            <span style={{ fontSize: 10, color: "#00f0ff", fontWeight: 800 }}>ZERO TRUST ENFORCED</span>
          </div>

          <pre style={{
            background: "#070414",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10.5,
            fontFamily: "monospace",
            color: "#00f0ff",
            lineHeight: 1.4
          }}>
{`spec:
  endpointSelector:
    matchLabels: {app: payment}
  ingress:
    - fromEndpoints: [{matchLabels: {app: api-gateway}}]`}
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
                THE AGENTIC KUBERNETES PLATFORM
              </span>
            </div>

            <h1 style={{ fontSize: "clamp(34px, 4.2vw, 56px)", fontWeight: 900, lineHeight: 1.08, letterSpacing: "-0.03em", marginBottom: 18, color: "#ffffff" }}>
              Teams Run Pods. <br />
              <span style={{
                background: "linear-gradient(135deg, #00f0ff 0%, #a855f7 50%, #10b981 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent"
              }}>
                AXIOM K8s Defends Clusters.
              </span>
            </h1>

            <p style={{ fontSize: 16, color: "#94a3b8", lineHeight: 1.6, marginBottom: 28, maxWidth: 580 }}>
              The Agentic Kubernetes Security Platform combining eBPF runtime threat detection, RBAC privilege escalation graphing, and Kyverno admission gates across EKS, GKE, and AKS.
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <Link
                href="/ebpf-telemetry"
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
                <span>Launch eBPF Telemetry</span>
                <ArrowRight size={15} />
              </Link>

              <Link
                href="/rbac-matrix"
                style={{
                  background: "rgba(14, 8, 38, 0.8)",
                  color: "#c4b5fd",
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
                <span>RBAC Graph</span>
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
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>eBPF Interception Latency</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#10b981", marginTop: 4 }}>&lt; 50 &mu;s</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>In-kernel escape kill</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Workloads Monitored</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#00f0ff", marginTop: 4 }}>480 Pods</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Live EKS, GKE &amp; AKS Nodes</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>RBAC Escalations Caught</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#ff6b00", marginTop: 4 }}>18 Chained Paths</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Least-privilege auto-fixes</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>CIS Benchmark Score</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#8b5cf6", marginTop: 4 }}>98.6%</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Automated remediation</div>
          </div>
        </div>
      </section>

      {/* 6 Flagship Studios Catalog */}
      <section style={{ maxWidth: 1360, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: "#f8fafc" }}>Flagship Kubernetes Security Studios</h2>
          <p style={{ fontSize: 13.5, color: "#94a3b8" }}>Enterprise K8s cluster posture and runtime threat defense inspired by Checkmarx One &amp; Black Duck Polaris.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
          <Link href="/ebpf-telemetry" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(0, 240, 255, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(0, 240, 255, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Server size={20} color="#00f0ff" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(0, 240, 255, 0.2)", color: "#00f0ff" }}>EBPF KERNEL</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>eBPF Tetragon Runtime Interceptor</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Monitor kernel syscalls, namespace hops, and binary executions inside live containers in sub-milliseconds.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Launch eBPF Monitor</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/rbac-matrix" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(244, 63, 94, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(244, 63, 94, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Lock size={20} color="#f43f5e" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(244, 63, 94, 0.2)", color: "#f43f5e" }}>RBAC GRAPH</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>RBAC Privilege Escalation Graph</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Analyze ClusterRoleBindings to unearth multi-hop paths to cluster-admin and generate least-privilege policies.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Inspect RBAC Paths</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/admission-controller" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShieldCheck size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>ADMISSION GATE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Pod Security Admission Gate</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Enforce PSA Baseline/Restricted profiles and Kyverno mutating webhooks to block privileged workloads.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Configure Admission Gates</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/network-policies" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(16, 185, 129, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(16, 185, 129, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Zap size={20} color="#10b981" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(16, 185, 129, 0.2)", color: "#10b981" }}>ZERO TRUST</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Network Policy Micro-Segmentation</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Generate Cilium and Calico default-deny network policies based on live pod-to-pod traffic flow observation.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Generate NetPol Rules</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/cis-k8s-benchmark" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(255, 107, 0, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(255, 107, 0, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShieldAlert size={20} color="#ff6b00" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(255, 107, 0, 0.2)", color: "#ff6b00" }}>CIS BENCHMARK</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>CIS Kubernetes Benchmark v1.8</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Audit kube-apiserver, etcd encryption, kubelet configs, and worker node compliance.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Run CIS Benchmark</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>

          <Link href="/scan" style={{ textDecoration: "none" }}>
            <div style={{ background: "rgba(21, 13, 56, 0.6)", border: "1px solid rgba(139, 92, 246, 0.35)", borderRadius: 14, padding: 22, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Server size={20} color="#8b5cf6" />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd" }}>INTERACTIVE</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Live Cluster Manifest Scanner</h3>
                <p style={{ fontSize: 12.5, color: "#94a3b8", lineHeight: 1.5 }}>Upload kubectl kubeconfig or paste Deployment YAMLs for immediate security posture auditing.</p>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#00f0ff" }}>
                <span>Scan K8s Workload</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
