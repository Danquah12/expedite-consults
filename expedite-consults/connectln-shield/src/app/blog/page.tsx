import { Suspense } from "react";
import { BlogExplorer } from "@/components/BlogExplorer";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const store = await readStore();

  return (
    <div>
      <section className="bg-cyber-grid py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
            CONNECTLN SHIELD RESEARCH &amp; ADVISORIES
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Cyber Threat &amp; Compliance Advisories
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">
            Field notes on real-world vulnerabilities, GDPR &amp; CCPA privacy
            engineering, SOC 2 cloud hardening, and rapid incident containment.
          </p>
        </div>
      </section>

      <section className="bg-white py-14 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="py-12 text-center text-sm text-slate-500">
                Loading security advisories...
              </div>
            }
          >
            <BlogExplorer articles={store.articles} />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
