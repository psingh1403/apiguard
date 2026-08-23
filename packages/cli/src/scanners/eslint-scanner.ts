import { execSync } from 'child_process';
import {
  Scanner,
  ScannerContext,
  createScannerResult,
} from './base-scanner';
import { ScannerStatusResult, UnifiedFinding } from '../types/finding.types';
import { createUnifiedFinding } from '../models/finding';

export class ESLintScanner implements Scanner {
  public id = 'eslint' as const;
  public displayName = 'ESLint';

  public async run(context: ScannerContext): Promise<ScannerStatusResult> {
    const startTime = Date.now();
    const targetFiles = (context.targetFiles || []).filter((f) =>
      /\.(js|jsx|ts|tsx|mjs|cjs)$/.test(f)
    );

    if (context.stagedOnly && targetFiles.length === 0) {
      return createScannerResult({
        source: this.id,
        displayName: this.displayName,
        findings: [],
        durationMs: Date.now() - startTime,
        skipped: true,
        skipReason: 'No staged JS/TS files',
      });
    }

    const findings: UnifiedFinding[] = [];
    const rootDir = context.rootDir;

    try {
      const fileArgs =
        targetFiles.length > 0
          ? targetFiles.map((f) => `"${f}"`).join(' ')
          : '.';

      const cmd = `npx eslint ${fileArgs} --format json --no-error-on-unmatched-pattern`;

      const output = execSync(cmd, {
        cwd: rootDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024,
      });

      this.parseEslintJson(output, rootDir, findings);
    } catch (err: any) {
      const stdout = (err.stdout || '').toString();
      if (stdout.trim().startsWith('[') || stdout.trim().startsWith('{')) {
        this.parseEslintJson(stdout, rootDir, findings);
      }
    }

    return createScannerResult({
      source: this.id,
      displayName: this.displayName,
      findings,
      durationMs: Date.now() - startTime,
    });
  }

  private parseEslintJson(
    jsonStr: string,
    rootDir: string,
    findings: UnifiedFinding[]
  ) {
    try {
      const jsonStart = jsonStr.indexOf('[');
      if (jsonStart < 0) return;
      const cleanJson = jsonStr.substring(jsonStart);
      const results: Array<{
        filePath: string;
        messages: Array<{
          ruleId: string | null;
          severity: number; // 1 = warn, 2 = error
          message: string;
          line?: number;
          column?: number;
        }>;
      }> = JSON.parse(cleanJson);

      for (const res of results) {
        for (const msg of res.messages) {
          const ruleId = msg.ruleId || 'eslint-syntax-error';
          const severity = msg.severity === 2 ? 'HIGH' : 'MEDIUM';

          findings.push(
            createUnifiedFinding({
              ruleId,
              severity,
              category: 'lint',
              file: res.filePath,
              line: msg.line,
              column: msg.column,
              message: msg.message,
              source: 'eslint',
              remediation: `Fix ESLint rule violation: ${ruleId}`,
              rootDir,
            })
          );
        }
      }
    } catch {
      // Ignored if output format doesn't parse
    }
  }
}
