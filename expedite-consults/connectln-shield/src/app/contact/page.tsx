import { Suspense } from "react";
import { ContactDesk } from "@/components/ContactDesk";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const store = await readStore();
  const sortedConsultations = [...store.consultations].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const sortedAssessments = [...store.assessments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div>
      <section className="bg-cyber-grid py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
            CONTACT &amp; INCIDENT TRIAGE
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Speak with a ConnectLn Shield security engineer
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">
            Schedule a VAPT scoping session, SOC 2 / GDPR &amp; CCPA readiness
            review, or reach our ConnectLn 24/7 SOC hotline at{" "}
            <strong className="text-[#38BDF8]">+1 (415) 555-0199</strong>.
          </p>
        </div>
      </section>

      <section className="bg-white py-14 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="py-12 text-center text-sm text-slate-500">
                Loading consultation desk...
              </div>
            }
          >
            <ContactDesk
              initialConsultations={sortedConsultations}
              initialAssessments={sortedAssessments}
            />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
