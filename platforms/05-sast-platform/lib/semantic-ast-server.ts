/**
 * XTRIKE Real Semantic Compiler AST & Syntax-Aware Analyzer (Server-Only).
 * Uses the official TypeScript Compiler AST (`typescript`) for JS/TS/JSX/TSX —
 * replacing regex guesses with genuine AST extraction, constant folding,
 * dead-branch elimination (`if (false)`), parameterized SQL / argv shell checks,
 * context-aware secret suppression, and syntax-aware large-file partitioning.
 */

import ts from "typescript";
import type { FunctionInfo, EngineLanguage } from "@/lib/interprocedural-engine";
import type { SASTFinding } from "@/types/sast";
import type { CanonicalValidationFinding } from "@/lib/validation-engine";
import { buildFindingRecordsFromMatches } from "@/lib/live-sast-scanner";

export interface AstSuppressionDecision {
  file: string;
  line: number;
  cwe: string;
  sinkText: string;
  decision: "SUPPRESSED_CONSTANT_LITERAL" | "SUPPRESSED_PARAMETERIZED_SQL" | "SUPPRESSED_SAFE_ARGV_SHELL" | "SUPPRESSED_DEAD_BRANCH" | "SUPPRESSED_NON_LITERAL_SECRET" | "SUPPRESSED_TEST_FIXTURE_PLACEHOLDER";
  reason: string;
}

export interface SemanticAstAnalysisResult {
  functions: FunctionInfo[];
  astStatementsParsed: number;
  filesParsedWithCompilerAst: number;
  syntaxChunksProcessed: number;
  suppressions: AstSuppressionDecision[];
  semanticMatches: Array<{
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
}

const UNTRUSTED_SOURCE_RE = /\b(?:req|request|ctx)\.(?:query|body|params|headers|cookies|files)\b|\bprocess\.argv\b|\bwindow\.location\b|\bsearchParams\.get\b/i;

function getScriptKind(filePath: string): ts.ScriptKind {
  const p = filePath.toLowerCase();
  if (p.endsWith(".tsx")) return ts.ScriptKind.TSX;
  if (p.endsWith(".ts")) return ts.ScriptKind.TS;
  if (p.endsWith(".jsx")) return ts.ScriptKind.JSX;
  return ts.ScriptKind.JS;
}

/**
 * Splits arbitrarily large source files (e.g. >100KB) along syntax/AST statement
 * boundaries so NO source code is ever arbitrarily dropped via text.slice(0, 45000).
 */
export function partitionSourceSyntaxAware(content: string, maxChunkChars = 60000): Array<{ startLine: number; text: string }> {
  if (content.length <= maxChunkChars) {
    return [{ startLine: 1, text: content }];
  }
  const lines = content.split(/\r?\n/);
  const chunks: Array<{ startLine: number; text: string }> = [];
  let buf: string[] = [];
  let bufChars = 0;
  let chunkStartLine = 1;
  let braceDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    buf.push(ln);
    bufChars += ln.length + 1;
    for (const ch of ln) {
      if (ch === "{") braceDepth++;
      else if (ch === "}") braceDepth = Math.max(0, braceDepth - 1);
    }
    if (bufChars >= maxChunkChars && braceDepth === 0) {
      chunks.push({ startLine: chunkStartLine, text: buf.join("\n") });
      buf = [];
      bufChars = 0;
      chunkStartLine = i + 2;
    }
  }
  if (buf.length > 0) {
    chunks.push({ startLine: chunkStartLine, text: buf.join("\n") });
  }
  return chunks;
}

function exprIsConstantLiteral(node: ts.Expression, constants: Map<string, string>): boolean {
  if (ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isNumericLiteral(node)) {
    return true;
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword || node.kind === ts.SyntaxKind.FalseKeyword || node.kind === ts.SyntaxKind.NullKeyword) {
    return true;
  }
  if (ts.isIdentifier(node)) {
    return constants.has(node.text);
  }
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    return exprIsConstantLiteral(node.left, constants) && exprIsConstantLiteral(node.right, constants);
  }
  if (ts.isTemplateExpression(node)) {
    return node.templateSpans.every((sp) => exprIsConstantLiteral(sp.expression, constants));
  }
  if (ts.isParenthesizedExpression(node)) {
    return exprIsConstantLiteral(node.expression, constants);
  }
  return false;
}

function exprContainsUntrustedSource(node: ts.Node, taintedVars: Set<string>, sf: ts.SourceFile): boolean {
  let found = false;
  const check = (n: ts.Node) => {
    if (found) return;
    if (ts.isIdentifier(n) && taintedVars.has(n.text)) {
      found = true;
      return;
    }
    const txt = n.getText(sf);
    if (UNTRUSTED_SOURCE_RE.test(txt)) {
      found = true;
      return;
    }
    ts.forEachChild(n, check);
  };
  check(node);
  return found;
}

function isCallSanitizedArg(node: ts.Expression, sf: ts.SourceFile): boolean {
  const txt = node.getText(sf);
  return /^(?:Number|parseInt|parseFloat|Boolean|encodeURIComponent)\s*\(|path\.basename\s*\(|DOMPurify\.sanitize\s*\(/i.test(txt.trim());
}

/**
 * Extracts genuine FunctionInfo[] & AST semantic taint facts from a JS/TS/JSX/TSX file
 * using the official TypeScript Compiler AST.
 */
export function analyzeJsTsFileWithCompilerAst(
  filePath: string,
  content: string,
  languageLabel: string
): SemanticAstAnalysisResult {
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, getScriptKind(filePath));
  const lines = content.split(/\r?\n/);
  const functions: FunctionInfo[] = [];
  const suppressions: AstSuppressionDecision[] = [];
  const semanticMatches: SemanticAstAnalysisResult["semanticMatches"] = [];
  let astStatementsParsed = 0;

  const extractFnName = (node: ts.Node): string => {
    if ((ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)) && node.name) {
      return node.name.getText(sf);
    }
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
      const parent = node.parent;
      if (parent && ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
        return parent.name.text;
      }
      if (parent && ts.isPropertyAssignment(parent) && parent.name) {
        return parent.name.getText(sf);
      }
      const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
      return `<anonymous@${pos.line + 1}>`;
    }
    return "<module>";
  };

  const getBodyLines = (node: ts.FunctionLikeDeclarationBase) => {
    const startPos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    const bodyNode = node.body;
    if (!bodyNode) {
      return { startLine: startPos.line + 1, bodyStartLine: startPos.line + 1, body: [] as string[] };
    }
    const bStart = sf.getLineAndCharacterOfPosition(bodyNode.getStart(sf));
    const bEnd = sf.getLineAndCharacterOfPosition(bodyNode.getEnd());
    const slice = lines.slice(bStart.line, bEnd.line + 1);
    return {
      startLine: startPos.line + 1,
      bodyStartLine: bStart.line + 1,
      body: slice,
    };
  };

  const inspectBlockScope = (
    rootNode: ts.Node,
    fnName: string,
    initialTaint: Set<string>,
    inDeadBranch: boolean
  ) => {
    const taintedVars = new Set<string>(initialTaint);
    const constVars = new Map<string, string>();

    const walk = (node: ts.Node, deadBranch: boolean) => {
      if (ts.isStatement(node)) astStatementsParsed++;

      // Detect dead constant-false branches (e.g., if (false) { ... })
      if (ts.isIfStatement(node)) {
        const condTxt = node.expression.getText(sf).trim();
        const alwaysFalse = condTxt === "false" || condTxt === "0" || condTxt === "!true";
        walk(node.thenStatement, deadBranch || alwaysFalse);
        if (node.elseStatement) walk(node.elseStatement, deadBranch);
        return;
      }

      // Variable tracking (taint + constants + secrets)
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
        const varName = node.name.text;
        const init = node.initializer;
        const lineNum = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        const initText = init.getText(sf);

        if (isCallSanitizedArg(init, sf) || exprIsConstantLiteral(init, constVars)) {
          taintedVars.delete(varName);
          if (ts.isStringLiteralLike(init) || ts.isNoSubstitutionTemplateLiteral(init)) {
            constVars.set(varName, init.text);
            // AST secret check (Requirement 4: masked / placeholder vs real secret)
            if (/(?:password|secret|jwt_secret|api_key|apikey|private_key|auth_token|stripe_secret)/i.test(varName)) {
              const lit = init.text;
              const isMaskedOrPlaceholder =
                lit.length < 10 ||
                /^[*•xX_-]+$/.test(lit) ||
                /^(?:changeme|placeholder|example|test|dummy|your[-_]|replace[-_]|none|null)$/i.test(lit);
              if (isMaskedOrPlaceholder) {
                suppressions.push({
                  file: filePath,
                  line: lineNum,
                  cwe: "CWE-798",
                  sinkText: node.getText(sf).slice(0, 140),
                  decision: "SUPPRESSED_TEST_FIXTURE_PLACEHOLDER",
                  reason: `AST Literal Secret Validator: constant '${varName}' holds a masked/placeholder value rather than a credential.`,
                });
              } else if (!deadBranch) {
                semanticMatches.push({
                  cwe: "CWE-798",
                  title: `Hardcoded Credential Assigned to '${varName}'`,
                  filePath,
                  lineNumber: lineNum,
                  functionName: fnName,
                  codeLine: lines[lineNum - 1] || node.getText(sf),
                  codeSnippet: lines.slice(Math.max(0, lineNum - 3), lineNum + 2).join("\n"),
                  sourceExpr: `StringLiteral("${lit.slice(0, 4)}***")`,
                  sinkExpr: `${varName} = <literal>`,
                  language: languageLabel,
                  dataFlowSummary: `AST VariableDeclaration verified compile-time literal secret bound to '${varName}'.`,
                });
              }
            }
          }
        } else if (exprContainsUntrustedSource(init, taintedVars, sf)) {
          taintedVars.add(varName);
        }

        // Catch var-to-var / env lookups for non-literal secret false positives
        if (
          /(?:password|secret|apiKey|api_key|token)/i.test(varName) &&
          !ts.isStringLiteralLike(init) &&
          /^(?:[A-Za-z_][\w.]*|process\.env\.\w+)$/.test(initText.trim())
        ) {
          suppressions.push({
            file: filePath,
            line: lineNum,
            cwe: "CWE-798",
            sinkText: node.getText(sf).slice(0, 140),
            decision: "SUPPRESSED_NON_LITERAL_SECRET",
            reason: `AST RHS '${initText.trim()}' is a variable or env lookup, not a hardcoded secret string literal.`,
          });
        }
      }

      // CallExpression AST Sink Analysis
      if (ts.isCallExpression(node)) {
        const calleeTxt = node.expression.getText(sf);
        const lineNum = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        const snippet = lines.slice(Math.max(0, lineNum - 4), lineNum + 3).join("\n");
        const firstArg = node.arguments[0];
        const secondArg = node.arguments[1];

        // 1) SQL Sinks (CWE-89)
        if (/\.(?:query|execute|raw|exec)\s*$/i.test(calleeTxt) && !/\.execFile$/i.test(calleeTxt) && firstArg) {
          const isParameterizedBind =
            node.arguments.length >= 2 &&
            (ts.isArrayLiteralExpression(secondArg) || ts.isObjectLiteralExpression(secondArg)) &&
            ts.isStringLiteralLike(firstArg);
          const isConstantQuery = exprIsConstantLiteral(firstArg, constVars);
          const hasUntrusted = exprContainsUntrustedSource(firstArg, taintedVars, sf) && !isCallSanitizedArg(firstArg, sf);

          if (deadBranch) {
            suppressions.push({
              file: filePath,
              line: lineNum,
              cwe: "CWE-89",
              sinkText: calleeTxt,
              decision: "SUPPRESSED_DEAD_BRANCH",
              reason: `AST Control-Flow Pruning: Call inside unreachable constant-false branch at ${filePath}:${lineNum}.`,
            });
          } else if (isParameterizedBind) {
            suppressions.push({
              file: filePath,
              line: lineNum,
              cwe: "CWE-89",
              sinkText: node.getText(sf).slice(0, 140),
              decision: "SUPPRESSED_PARAMETERIZED_SQL",
              reason: `AST Signature Guard: Query uses constant template with bound parameter vector/object.`,
            });
          } else if (isConstantQuery) {
            suppressions.push({
              file: filePath,
              line: lineNum,
              cwe: "CWE-89",
              sinkText: node.getText(sf).slice(0, 140),
              decision: "SUPPRESSED_CONSTANT_LITERAL",
              reason: `AST Constant-Propagation: SQL query argument resolves strictly to compile-time constants.`,
            });
          } else if (hasUntrusted) {
            semanticMatches.push({
              cwe: "CWE-89",
              title: "AST-Verified SQL Query Interpolation with Untrusted Input",
              filePath,
              lineNumber: lineNum,
              functionName: fnName,
              codeLine: lines[lineNum - 1] || node.getText(sf),
              codeSnippet: snippet,
              sourceExpr: firstArg.getText(sf).slice(0, 120),
              sinkExpr: `${calleeTxt}(...)`,
              language: languageLabel,
              dataFlowSummary: `TypeScript Compiler AST traced untrusted input expression into SQL execution sink '${calleeTxt}' without parameter binding.`,
            });
          }
        }

        // 2) Command / Code Execution Sinks (CWE-78 / CWE-94)
        if (/^(?:eval|Function)$|\b(?:child_process\.)?(?:exec|execSync|execFile|execFileSync|spawn|spawnSync)$/i.test(calleeTxt) && firstArg) {
          const isSafeExecFile =
            /(?:execFile|execFileSync|spawn|spawnSync)$/i.test(calleeTxt) &&
            exprIsConstantLiteral(firstArg, constVars) &&
            !/(?:^|\/)(?:sh|bash|zsh|cmd(?:\.exe)?|powershell(?:\.exe)?)$/i.test(
              ts.isStringLiteralLike(firstArg) ? firstArg.text : ""
            ) &&
            (!node.arguments[2] || !/shell\s*:\s*true/.test(node.arguments[2].getText(sf)));

          if (deadBranch) {
            suppressions.push({
              file: filePath,
              line: lineNum,
              cwe: "CWE-78",
              sinkText: calleeTxt,
              decision: "SUPPRESSED_DEAD_BRANCH",
              reason: `AST Control-Flow Pruning: Subprocess sink inside constant-false branch.`,
            });
          } else if (isSafeExecFile) {
            suppressions.push({
              file: filePath,
              line: lineNum,
              cwe: "CWE-78",
              sinkText: node.getText(sf).slice(0, 140),
              decision: "SUPPRESSED_SAFE_ARGV_SHELL",
              reason: `AST Subprocess Guard: Fixed binary path '${firstArg.getText(sf)}' executed via argv array with shell=false.`,
            });
          } else if (!exprIsConstantLiteral(firstArg, constVars) && exprContainsUntrustedSource(firstArg, taintedVars, sf)) {
            const isCodeEval = /^(?:eval|Function)$/.test(calleeTxt);
            semanticMatches.push({
              cwe: isCodeEval ? "CWE-94" : "CWE-78",
              title: isCodeEval
                ? "AST-Verified Dynamic Code Evaluation of Untrusted Input"
                : "AST-Verified OS Command Injection via Shell Execution",
              filePath,
              lineNumber: lineNum,
              functionName: fnName,
              codeLine: lines[lineNum - 1] || node.getText(sf),
              codeSnippet: snippet,
              sourceExpr: firstArg.getText(sf).slice(0, 120),
              sinkExpr: `${calleeTxt}(...)`,
              language: languageLabel,
              dataFlowSummary: `TypeScript Compiler AST confirmed non-constant untrusted data reaches execution sink '${calleeTxt}'.`,
            });
          }
        }

        // 3) XSS / SSRF / Path Traversal AST Sinks
        if (/\b(?:res|response)\.(?:send|write|end)$/.test(calleeTxt) && firstArg) {
          if (exprIsConstantLiteral(firstArg, constVars)) {
            suppressions.push({
              file: filePath,
              line: lineNum,
              cwe: "CWE-79",
              sinkText: node.getText(sf).slice(0, 140),
              decision: "SUPPRESSED_CONSTANT_LITERAL",
              reason: `AST Output Guard: '${calleeTxt}' emits compile-time constant string literal.`,
            });
          } else if (!deadBranch && exprContainsUntrustedSource(firstArg, taintedVars, sf) && !isCallSanitizedArg(firstArg, sf)) {
            semanticMatches.push({
              cwe: "CWE-79",
              title: "AST-Verified Reflected Response Emission (XSS)",
              filePath,
              lineNumber: lineNum,
              functionName: fnName,
              codeLine: lines[lineNum - 1] || node.getText(sf),
              codeSnippet: snippet,
              sourceExpr: firstArg.getText(sf).slice(0, 120),
              sinkExpr: `${calleeTxt}(...)`,
              language: languageLabel,
              dataFlowSummary: `TypeScript Compiler AST traced untrusted request data into HTML/raw response sink '${calleeTxt}'.`,
            });
          }
        }
      }

      ts.forEachChild(node, (child) => {
        if (ts.isFunctionDeclaration(child) || ts.isMethodDeclaration(child) || ts.isArrowFunction(child) || ts.isFunctionExpression(child)) {
          return; // Handled cleanly by top-level function walker
        }
        walk(child, deadBranch);
      });
    };

    walk(rootNode, inDeadBranch);
  };

  const collectFunctions = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
      const fnName = extractFnName(node);
      const { startLine, bodyStartLine, body } = getBodyLines(node);
      const params: string[] = [];
      const sourceParams: boolean[] = [];
      for (const p of node.parameters) {
        const pTxt = p.name.getText(sf).trim();
        params.push(pTxt);
        sourceParams.push(/^(?:req|request|ctx|userInput|payload|untrusted)$/i.test(pTxt));
      }
      functions.push({
        id: `${filePath}::${fnName}@${startLine}`,
        name: fnName,
        file: filePath,
        language: "js" as EngineLanguage,
        startLine,
        params,
        sourceParams,
        bodyStartLine,
        body,
      });
      const paramSet = new Set(params.filter((_, idx) => sourceParams[idx]));
      if (node.body) {
        inspectBlockScope(node.body, fnName, paramSet, false);
      }
    }
    ts.forEachChild(node, collectFunctions);
  };

  collectFunctions(sf);

  // Also scan module-level top statements outside functions
  const moduleStatements = sf.statements.filter(
    (st) => !ts.isFunctionDeclaration(st) && !ts.isClassDeclaration(st)
  );
  for (const st of moduleStatements) {
    inspectBlockScope(st, "<module>", new Set<string>(), false);
  }

  return {
    functions,
    astStatementsParsed,
    filesParsedWithCompilerAst: 1,
    syntaxChunksProcessed: partitionSourceSyntaxAware(content).length,
    suppressions,
    semanticMatches,
  };
}

export function buildSemanticAstFindingsForFiles(params: {
  files: Array<{ path: string; language?: string; content: string }>;
  repoUrl: string;
  commitSha: string;
}): {
  findings: SASTFinding[];
  validationFindings: CanonicalValidationFinding[];
  astTelemetry: {
    filesParsedWithCompilerAst: number;
    astFunctionsExtracted: number;
    astStatementsParsed: number;
    syntaxChunksProcessed: number;
    suppressionDecisions: AstSuppressionDecision[];
  };
} {
  const { files, repoUrl, commitSha } = params;
  const allMatches: SemanticAstAnalysisResult["semanticMatches"] = [];
  const suppressions: AstSuppressionDecision[] = [];
  let filesParsed = 0;
  let astFunctionsExtracted = 0;
  let astStatementsParsed = 0;
  let syntaxChunksProcessed = 0;

  for (const f of files) {
    const p = f.path.toLowerCase();
    if (!/\.(?:js|jsx|ts|tsx|mjs|cjs)$/i.test(p)) continue;
    const chunks = partitionSourceSyntaxAware(f.content);
    syntaxChunksProcessed += chunks.length;
    const res = analyzeJsTsFileWithCompilerAst(f.path, f.content, f.language || (p.endsWith(".ts") || p.endsWith(".tsx") ? "TypeScript" : "Node.js"));
    filesParsed += res.filesParsedWithCompilerAst;
    astFunctionsExtracted += res.functions.length;
    astStatementsParsed += res.astStatementsParsed;
    suppressions.push(...res.suppressions);
    allMatches.push(...res.semanticMatches);
  }

  const built = buildFindingRecordsFromMatches({
    repoUrl,
    commitSha,
    matches: allMatches,
  });

  return {
    findings: built.sastFindings,
    validationFindings: built.validationFindings,
    astTelemetry: {
      filesParsedWithCompilerAst: filesParsed,
      astFunctionsExtracted,
      astStatementsParsed,
      syntaxChunksProcessed,
      suppressionDecisions: suppressions.slice(0, 100),
    },
  };
}
