import { NextResponse } from "next/server";
import FINDINGS from "@/data/findings";
import type { SASTFinding } from "@/types/sast";
import { verifyExportedBundleOffline } from "@/lib/evidence-core";
import {
  verifyAssessmentV53,
  computeV53FiveDimensionRisk,
  runV53EighteenTestAcceptanceSuite,
  buildCanonicalFindingV53Record,
  XTRIKE_V53_POSTGRES_DDL,
} from "@/lib/xtrike-v53-engine";

export async function GET() {
  const verification = verifyAssessmentV53(FINDINGS);
  const risk5D = computeV53FiveDimensionRisk(FINDINGS);
  const acceptance18 = runV53EighteenTestAcceptanceSuite(FINDINGS);
  const canonicalRegistry = FINDINGS.map((f) => buildCanonicalFindingV53Record(f));

  return NextResponse.json({
    dataSource: "REFERENCE_FIXTURE",
    dataSourceNotice:
      "GET verifies the bundled demonstration corpus only. It is NOT the result of any repository scan.",
    specVersion: "XTRIKE-SAST-DESK-v5.3.0",
    verification,
    fiveDimensionRisk: risk5D,
    acceptanceSuite18: acceptance18,
    canonicalFindingCount: canonicalRegistry.length,
    canonicalRegistrySample: canonicalRegistry.slice(0, 5),
    postgresSchemaDdl: XTRIKE_V53_POSTGRES_DDL,
  });
}

export async function POST(req: Request) {
  try {
    const rawBody = (await req.json()) as Record<string, unknown>;
    if (
      rawBody &&
      typeof rawBody === "object" &&
      (rawBody.schemaVersion === "XTRIKE-EXPORT-BUNDLE-v6.3.0" ||
        Array.isArray(rawBody.records) ||
        rawBody.evidenceCore)
    ) {
      const offlineResult = verifyExportedBundleOffline(rawBody);
      return NextResponse.json(
        {
          specVersion: "XTRIKE-EVIDENCE-CORE-v6.3.0",
          verifier: "XTRIKE-OFFLINE-BUNDLE-VERIFIER-v6.3.0",
          ...offlineResult,
        },
        { status: offlineResult.valid ? 200 : 422 }
      );
    }

    const body = rawBody as { findings?: SASTFinding[] };
    // XT-631-01: never substitute the bundled fixture corpus for a caller's (empty) findings. A POST without
    // findings is rejected; the labelled fixture is only available via GET.
    if (!Array.isArray(body?.findings) || body.findings.length === 0) {
      return NextResponse.json(
        {
          valid: false,
          error: "NO_FINDINGS_SUPPLIED",
          detail:
            "POST body must contain a non-empty `findings` array or an exported evidence bundle. The bundled reference fixture is never used as a fallback.",
        },
        { status: 400 }
      );
    }
    const targetFindings = body.findings;

    const verification = verifyAssessmentV53(targetFindings);
    const risk5D = computeV53FiveDimensionRisk(targetFindings);
    const acceptance18 = runV53EighteenTestAcceptanceSuite(targetFindings);
    const canonicalRegistry = targetFindings.map((f) => buildCanonicalFindingV53Record(f));

    return NextResponse.json({
      specVersion: "XTRIKE-SAST-DESK-v5.3.0",
      verification,
      fiveDimensionRisk: risk5D,
      acceptanceSuite18: acceptance18,
      canonicalRegistry,
    });
  } catch (err) {
    return NextResponse.json(
      {
        valid: false,
        error: "EVIDENCE_BUNDLE_VERIFICATION_FAILED",
        detail: err instanceof Error ? err.message : "Invalid evidence bundle payload",
      },
      { status: 400 }
    );
  }
}
