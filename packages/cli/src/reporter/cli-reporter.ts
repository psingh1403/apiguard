import {
  QualityGateResult,
  ScannerStatusResult,
  UnifiedFinding,
} from '../types/finding.types';

// ANSI styling helpers (zero external dependencies)
const useColor = process.env.NO_COLOR === undefined && process.stdout.isTTY !== false;

const c = {
  reset: (s: string) => (useColor ? `\x1b[0m${s}\x1b[0m` : s),
  bold: (s: string) => (useColor ? `\x1b[1m${s}\x1b[22m` : s),
  green: (s: string) => (useColor ? `\x1b[32m${s}\x1b[39m` : s),
  red: (s: string) => (useColor ? `\x1b[31m${s}\x1b[39m` : s),
  yellow: (s: string) => (useColor ? `\x1b[33m${s}\x1b[39m` : s),
  cyan: (s: string) => (useColor ? `\x1b[36m${s}\x1b[39m` : s),
  gray: (s: string) => (useColor ? `\x1b[90m${s}\x1b[39m` : s),
  magenta: (s: string) => (useColor ? `\x1b[35m${s}\x1b[39m` : s),
};

export class CliReporter {
  public static printSummary(
    scannerResults: ScannerStatusResult[],
    gateResult: QualityGateResult
  ) {
    console.log('');
    console.log(c.bold(c.cyan('APIGuard Static Analysis')));
    console.log('');

    // Print Scanner checklist matching exact specification
    for (const res of scannerResults) {
      const icon = res.passed
        ? c.green('✓')
        : c.red('✗');

      const name = res.displayName.padEnd(16, ' ');

      const statusText = res.passed
        ? c.green('PASS')
        : c.red(res.summary);

      console.log(`${icon} ${name} ${statusText}`);
    }

    console.log('');

    // Print Quality Gate Result
    if (gateResult.passed) {
      console.log(c.bold(c.green('Quality Gate: PASSED')));
      console.log('');
    } else {
      console.log(c.bold(c.red('Quality Gate: FAILED')));
      console.log('');

      // Print Violations
      for (const violation of gateResult.violations) {
        console.log(
          c.yellow(
            `  • ${violation.severity} threshold violated: found ${violation.count} (max allowed: ${violation.threshold})`
          )
        );
      }

      console.log('');
      console.log(c.red('Commit blocked.'));
      console.log(c.gray('Fix the reported issues and try again.'));
      console.log('');
    }
  }

  public static printDetailedFindings(findings: UnifiedFinding[]) {
    if (findings.length === 0) return;

    console.log(c.bold('--- Detailed Security & Quality Findings ---'));
    console.log('');

    // Group findings by file
    const byFile = new Map<string, UnifiedFinding[]>();
    for (const f of findings) {
      const list = byFile.get(f.file) || [];
      list.push(f);
      byFile.set(f.file, list);
    }

    for (const [file, items] of byFile.entries()) {
      console.log(`📁 ${c.bold(c.cyan(file))}`);

      for (const item of items) {
        const sevColor =
          item.severity === 'CRITICAL'
            ? c.red
            : item.severity === 'HIGH'
            ? c.magenta
            : item.severity === 'MEDIUM'
            ? c.yellow
            : c.gray;

        const loc = item.line ? `:${item.line}${item.column ? `:${item.column}` : ''}` : '';
        console.log(
          `  ${sevColor(`[${item.severity}]`)} ${c.gray(item.ruleId)}${c.gray(loc)} - ${item.message}`
        );

        if (item.remediation) {
          console.log(`    ${c.gray('↳ Fix:')} ${item.remediation}`);
        }
      }
      console.log('');
    }
  }

  public static printJson(
    scannerResults: ScannerStatusResult[],
    gateResult: QualityGateResult,
    allFindings: UnifiedFinding[]
  ) {
    const output = {
      timestamp: new Date().toISOString(),
      qualityGate: gateResult,
      scanners: scannerResults.map((s) => ({
        source: s.source,
        displayName: s.displayName,
        passed: s.passed,
        summary: s.summary,
        durationMs: s.durationMs,
        findingCount: s.findings.length,
      })),
      findings: allFindings,
    };

    console.log(JSON.stringify(output, null, 2));
  }
}
