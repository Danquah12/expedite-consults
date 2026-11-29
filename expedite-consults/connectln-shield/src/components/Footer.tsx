import Link from "next/link";
import { Mail, MapPin, PhoneCall, ShieldCheck } from "lucide-react";
import { ConnectLnShieldLogo } from "./ConnectLnShieldLogo";

export function Footer() {
  return (
    <footer className="bg-[#07101E] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-4 space-y-4">
            <Link href="/" className="inline-block">
              <ConnectLnShieldLogo />
            </Link>
            <p className="text-sm leading-relaxed text-slate-400 max-w-sm">
              Cyber security &amp; secure software engineering built for US and
              global digital enterprises. We find real vulnerabilities, close
              them fast, and engineer systems resilient from line one.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              ConnectLn 24/7 SOC: +1 (415) 555-0199
            </div>
          </div>

          {/* Services */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[#38BDF8]">
              Security Practices
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/services#managed-cyber-security"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Managed Cyber Security
                </Link>
              </li>
              <li>
                <Link
                  href="/services#penetration-testing-vapt"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Penetration Testing &amp; VAPT
                </Link>
              </li>
              <li>
                <Link
                  href="/services#security-compliance-audit"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  SOC 2 / HIPAA / ISO 27001 / PCI DSS
                </Link>
              </li>
              <li>
                <Link
                  href="/services#gdpr-ccpa-privacy-compliance"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  GDPR &amp; CCPA Privacy Compliance
                </Link>
              </li>
              <li>
                <Link
                  href="/services#incident-response"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Incident Response
                </Link>
              </li>
              <li>
                <Link
                  href="/services#devsecops-secure-code-review"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  DevSecOps &amp; Secure Code Review
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[#38BDF8]">
              Company
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="text-slate-400 hover:text-white transition-colors">
                  About ConnectLn Shield
                </Link>
              </li>
              <li>
                <Link
                  href="/services#assessment"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Posture Self-Assessment
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-slate-400 hover:text-white transition-colors">
                  Security Advisories
                </Link>
              </li>
              <li>
                <Link href="/careers" className="text-slate-400 hover:text-white transition-colors">
                  Careers
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-slate-400 hover:text-white transition-colors">
                  Contact &amp; Triage
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[#38BDF8]">
              Reach Us
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <PhoneCall className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <a
                  href="tel:+14155550199"
                  className="hover:text-white transition-colors"
                >
                  ConnectLn 24/7 SOC +1 (415) 555-0199
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <a
                  href="mailto:security@connectln.app"
                  className="hover:text-white transition-colors"
                >
                  security@connectln.app
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <span>San Francisco, CA · New York, NY · London, UK</span>
              </li>
              <li className="flex items-start gap-2.5 pt-1">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs text-slate-400">
                  SOC 2 Type II · HIPAA · ISO 27001 · PCI DSS · CCPA/GDPR
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} ConnectLn Shield (shield.connectln.app). All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <span>Responsible Disclosure</span>
            <span>GDPR &amp; CCPA Privacy Notice</span>
            <span>Terms of Engagement</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
