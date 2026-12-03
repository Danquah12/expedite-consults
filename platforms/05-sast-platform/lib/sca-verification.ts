/**
 * Ecosystem-specific SCA verification protocol (XT-631-14).
 *
 * A vulnerable-dependency finding must be verified with the dependency-resolution tooling of ITS OWN ecosystem.
 * A Maven `pom.xml` finding must never be told to inspect `package-lock.json` or run `npm audit`.
 *
 * Pure module (no imports).
 */
export interface ScaEcosystemProtocol {
  ecosystem: string;
  resolvedEvidence: string[];
  steps: (patchedDependency: string) => string[];
  resolutionNote: string;
}

interface ProtocolDef {
  match: RegExp;
  protocol: ScaEcosystemProtocol;
}

const DEFS: ProtocolDef[] = [
  {
    match: /(?:^|\/)pom\.xml$/i,
    protocol: {
      ecosystem: "Java / Maven",
      resolvedEvidence: ["pom.xml", "effective POM (mvn help:effective-pom)", "resolved dependency tree (mvn dependency:tree -Dverbose)"],
      resolutionNote:
        "Resolved transitive version from the effective POM / `mvn dependency:tree` and first-party import/call-site reachability of the vulnerable package API.",
      steps: (p) => [
        `1. Resolve the effective version: run \`mvn -q help:effective-pom\` and \`mvn dependency:tree -Dverbose\` and compare the resolved version (including transitive and managed versions) against the advisory's affected range.`,
        `2. Inspect first-party imports and call sites to verify whether the vulnerable package API is invoked with untrusted input.`,
        `3. Pin the patched release (${p}) in pom.xml (or <dependencyManagement>), re-run \`mvn dependency:tree\`, then \`osv-scanner --lockfile=pom.xml\` (or \`mvn org.owasp:dependency-check-maven:check\`) and the unit/regression tests (\`mvn test\`).`,
      ],
    },
  },
  {
    match: /(?:^|\/)build\.gradle(?:\.kts)?$|(?:^|\/)gradle\.lockfile$/i,
    protocol: {
      ecosystem: "Java / Gradle",
      resolvedEvidence: ["build.gradle(.kts)", "gradle.lockfile", "resolved graph (gradle dependencies)"],
      resolutionNote: "Resolved version from `gradle dependencies` / dependency locking and first-party call-site reachability.",
      steps: (p) => [
        `1. Resolve the graph: \`./gradlew dependencies --configuration runtimeClasspath\` (or \`dependencyInsight --dependency <name>\`) and compare against the advisory's affected range.`,
        `2. Inspect first-party imports and call sites for use of the vulnerable API with untrusted input.`,
        `3. Pin the patched release (${p}) via a version constraint, refresh locks (\`./gradlew dependencies --write-locks\`), re-scan with \`osv-scanner\`, and run \`./gradlew test\`.`,
      ],
    },
  },
  {
    match: /(?:^|\/)(?:package\.json|package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/i,
    protocol: {
      ecosystem: "JavaScript / npm",
      resolvedEvidence: ["package.json", "package-lock.json / yarn.lock / pnpm-lock.yaml"],
      resolutionNote: "Resolved transitive version in package-lock.json / yarn.lock / pnpm-lock.yaml and first-party import/call-site reachability of the vulnerable package export.",
      steps: (p) => [
        `1. Verify the resolved package version in the lockfile (package-lock.json / yarn.lock / pnpm-lock.yaml) against the advisory's affected SemVer range (\`npm ls <package>\`).`,
        `2. Inspect first-party import statements and call sites to verify whether the vulnerable package API is invoked with untrusted input.`,
        `3. Pin the patched release (${p}), regenerate the lockfile, and run \`npm audit --omit=dev\` plus unit regression tests.`,
      ],
    },
  },
  {
    match: /(?:^|\/)(?:requirements[\w.-]*\.txt|pyproject\.toml|Pipfile(?:\.lock)?|poetry\.lock|setup\.py)$/i,
    protocol: {
      ecosystem: "Python",
      resolvedEvidence: ["requirements*.txt / pyproject.toml / Pipfile", "lockfile (poetry.lock / Pipfile.lock / hashed requirements)", "installed distributions (pip freeze)"],
      resolutionNote: "Resolved installed version (pip freeze / lockfile) and first-party call-site reachability of the vulnerable module.",
      steps: (p) => [
        `1. Resolve installed versions in a clean virtualenv (\`pip install -r requirements.txt && pip freeze\`, or the lockfile) and compare against the advisory's affected range.`,
        `2. Inspect first-party imports and call sites for use of the vulnerable API with untrusted input.`,
        `3. Pin the patched release (${p}), re-lock, run \`pip-audit\` (or \`osv-scanner\`) and the test suite (\`pytest\`).`,
      ],
    },
  },
  {
    match: /(?:^|\/)go\.(?:mod|sum)$/i,
    protocol: {
      ecosystem: "Go",
      resolvedEvidence: ["go.mod", "go.sum", "module graph (go list -m all)"],
      resolutionNote: "Resolved module version from the module graph and reachability of the vulnerable symbol (govulncheck).",
      steps: (p) => [
        `1. Resolve the module graph: \`go list -m all\` and \`go mod graph\`, compare against the advisory's affected range.`,
        `2. Run \`govulncheck ./...\` to determine whether the vulnerable symbol is actually reachable from first-party code.`,
        `3. Upgrade to the patched release (${p}) with \`go get\`, run \`go mod tidy\`, then \`go test ./...\`.`,
      ],
    },
  },
  {
    match: /(?:^|\/)Cargo\.(?:toml|lock)$/i,
    protocol: {
      ecosystem: "Rust / Cargo",
      resolvedEvidence: ["Cargo.toml", "Cargo.lock", "cargo tree"],
      resolutionNote: "Resolved crate version from Cargo.lock and first-party reachability.",
      steps: (p) => [
        `1. Resolve versions: \`cargo tree -i <crate>\` and Cargo.lock; compare against the advisory's affected range.`,
        `2. Inspect first-party use of the vulnerable API with untrusted input.`,
        `3. Update to the patched release (${p}) with \`cargo update -p <crate>\`, run \`cargo audit\` and \`cargo test\`.`,
      ],
    },
  },
  {
    match: /(?:^|\/)composer\.(?:json|lock)$/i,
    protocol: {
      ecosystem: "PHP / Composer",
      resolvedEvidence: ["composer.json", "composer.lock"],
      resolutionNote: "Resolved package version from composer.lock and first-party call-site reachability.",
      steps: (p) => [
        `1. Resolve versions from composer.lock (\`composer show -t\`) and compare against the advisory's affected range.`,
        `2. Inspect first-party call sites for use of the vulnerable API with untrusted input.`,
        `3. Require the patched release (${p}), update composer.lock, run \`composer audit\` and the test suite.`,
      ],
    },
  },
  {
    match: /\.(?:csproj|vbproj|fsproj)$|(?:^|\/)(?:packages\.config|packages\.lock\.json|Directory\.Packages\.props)$/i,
    protocol: {
      ecosystem: ".NET / NuGet",
      resolvedEvidence: ["*.csproj / Directory.Packages.props", "packages.lock.json / obj/project.assets.json"],
      resolutionNote: "Resolved package version from NuGet assets (including transitive) and first-party call-site reachability.",
      steps: (p) => [
        `1. Resolve versions: \`dotnet list package --vulnerable --include-transitive\` and compare against the advisory's affected range.`,
        `2. Inspect first-party call sites for use of the vulnerable API with untrusted input.`,
        `3. Upgrade to the patched release (${p}), restore with locked mode (\`dotnet restore --locked-mode\`) and run \`dotnet test\`.`,
      ],
    },
  },
  {
    match: /(?:^|\/)Gemfile(?:\.lock)?$/i,
    protocol: {
      ecosystem: "Ruby / Bundler",
      resolvedEvidence: ["Gemfile", "Gemfile.lock"],
      resolutionNote: "Resolved gem version from Gemfile.lock and first-party call-site reachability.",
      steps: (p) => [
        `1. Resolve versions from Gemfile.lock (\`bundle list\`) and compare against the advisory's affected range.`,
        `2. Inspect first-party call sites for use of the vulnerable API with untrusted input.`,
        `3. Update to the patched release (${p}) with \`bundle update <gem>\`, run \`bundle audit\` and the test suite.`,
      ],
    },
  },
];

const GENERIC: ScaEcosystemProtocol = {
  ecosystem: "Unclassified ecosystem",
  resolvedEvidence: ["dependency manifest", "lockfile / resolved dependency graph for this ecosystem"],
  resolutionNote:
    "Ecosystem could not be classified from the manifest path; resolve the dependency graph with that ecosystem's native tooling before triage.",
  steps: (p) => [
    `1. Identify the package manager for this manifest and resolve the full dependency graph with its native tooling.`,
    `2. Inspect first-party call sites for use of the vulnerable API with untrusted input.`,
    `3. Pin the patched release (${p}), regenerate the lock/resolution data, re-scan (e.g. \`osv-scanner\`) and run the project's test suite.`,
  ],
};

export function scaProtocolForManifest(filePath: string): ScaEcosystemProtocol {
  const hit = DEFS.find((d) => d.match.test(filePath || ""));
  return hit ? hit.protocol : GENERIC;
}

/** Commands that belong to the JS ecosystem only; used by tests to prove cross-ecosystem leakage is gone. */
export const JS_ONLY_SCA_TOKENS = /\b(?:npm audit|package-lock\.json|yarn\.lock|pnpm-lock|npm ls)\b/i;
