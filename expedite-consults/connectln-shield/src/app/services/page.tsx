import { CheckCircle2, Clock } from "lucide-react";
import { ConsultationTriggerButton } from "@/components/HomeClientSections";
import { SelfAssessmentTool } from "@/components/SelfAssessmentTool";
import { ServiceIcon } from "@/components/ServiceIcon";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const store = await readStore();
  const services = store.services;

  return (
    <div>
      {/* Header */}
      <section className="bg-cyber-grid py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
              SECURITY SERVICES &amp; SELF-ASSESSMENT
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Practical cyber security &amp; compliance for modern enterprises
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-300">
              Every engagement focuses on measurable risk reduction—clear
              findings, direct developer guidance, and verification re-tests so
              weaknesses stay closed across SOC 2, HIPAA, ISO 27001, and GDPR/CCPA.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href="#assessment"
                className="rounded-full bg-[#38BDF8] px-6 py-3 text-sm font-semibold text-[#07101E] hover:bg-[#5cd0fb] transition-colors"
              >
                Run SOC 2 &amp; GDPR/CCPA Self-Assessment
              </a>
              <ConsultationTriggerButton
                label="Request custom scope"
                variant="outline"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Detailed breakdown of all 6 security practices */}
      <section className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7]">
              SIX CORE PRACTICES
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#07101E]">
              Deep technical coverage across every layer
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8">
            {services.map((service, index) => (
              <div
                key={service.slug}
                id={service.slug}
                className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  {/* Left Info */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0A192F] shrink-0">
                        <ServiceIcon
                          iconKey={service.iconKey}
                          className="h-6 w-6 text-[#38BDF8]"
                        />
                      </div>
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#0284C7]">
                          0{index + 1} · PRACTICE
                        </span>
                        <h3 className="text-xl font-bold text-[#07101E]">
                          {service.title}
                        </h3>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-600">
                      {service.fullDescription}
                    </p>

                    <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                      <Clock className="h-4 w-4 text-[#0284C7]" />
                      <span>Typical timeline: {service.timeline}</span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {service.standards.map((std) => (
                        <span
                          key={std}
                          className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[11px] font-medium text-slate-700"
                        >
                          {std}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Right Deliverables */}
                  <div className="lg:col-span-7 flex flex-col justify-between rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-5 sm:p-6">
                    <div>
                      <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                        What you receive
                      </h4>
                      <ul className="mt-4 space-y-3">
                        {service.deliverables.map((item) => (
                          <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                      <span className="text-xs text-slate-500">
                        Includes developer remediation sync &amp; executive summary
                      </span>
                      <ConsultationTriggerButton
                        label={`Scope ${service.title.split(" ")[0]} engagement`}
                        serviceFocus={service.title}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Security, SOC 2 & GDPR/CCPA Self-Assessment Tool */}
      <SelfAssessmentTool />
    </div>
  );
}
