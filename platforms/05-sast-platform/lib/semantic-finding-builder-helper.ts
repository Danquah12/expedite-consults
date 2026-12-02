import { scanFilesWithEnterpriseEngines } from "@/lib/enterprise-sast-engine";
import { validateSourceProvenance } from "@/lib/source-provenance";
import { synchronizeFindingWithEvidenceLedger } from "@/lib/finding-evidence-ledger";
import type { SASTFinding } from "@/types/sast";
import type { CanonicalValidationFinding } from "@/lib/validation-engine";

export function buildFindingRecordsFromScanInput(params: {
  repoUrl: string;
  commitSha: string;
  matches: Array<{
    cwe: string;
    title: string;
    filePath: string;
    lineNumber: number;
    functionName: string;
    codeLine: string;
    codeSnippet: string;
    sourceExpr: string;
    sinkExpr: string;
    language: string;
    dataFlowSummary: string;
  }>;
}): {
  sastFindings: SASTFinding[];
  validationFindings: CanonicalValidationFinding[];
} {
  const synthFiles = params.matches.map((m, idx) => ({
    path: m.filePath || `ast_module_${idx}.ts`,
    language: m.language,
    content: `${m.codeSnippet || m.codeLine}`,
  }));

  if (synthFiles.length === 0) {
    return { sastFindings: [], validationFindings: [] };
  }

  const scanRes = scanFilesWithEnterpriseEngines({
    files: synthFiles,
    repoUrl: params.repoUrl,
    branch: "main",
    commitSha: params.commitSha,
    primaryLanguage: params.matches[0]?.language || "TypeScript",
    selectedEngines: ["XTRIKE AST-Query", "XTRIKE DeepFlow", "XTRIKE StructSCA", "XTRIKE XQL"],
    liveGitHubFetched: true,
  });

  // Enrich with exact AST match provenance when needed
  const sastFindings = scanRes.findings.map((f, i) => {
    const match = params.matches[i];
    if (!match) return f;
    const synced = synchronizeFindingWithEvidenceLedger(
      {
        ...f,
        taintPath: [
          `[AST Source] ${match.sourceExpr}`,
          `[AST Dataflow] ${match.dataFlowSummary}`,
          `[AST Sink ${match.filePath}:${match.lineNumber}] ${match.sinkExpr}`,
        ],
        source: match.sourceExpr,
        sourceProvenance: validateSourceProvenance(f, match.codeSnippet),
      },
      params.commitSha,
      params.repoUrl
    );
    return synced;
  });

  return {
    sastFindings,
    validationFindings: scanRes.validationFindings,
  };
}
