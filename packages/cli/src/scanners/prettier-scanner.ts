import { execSync } from 'child_process';
import {
  Scanner,
  ScannerContext,
  createScannerResult,
} from './base-scanner';
import { ScannerStatusResult, UnifiedFinding } from '../types/finding.types';
import { createUnifiedFinding } from '../models/finding';

export class PrettierScanner implements Scanner {
  public id = 'prettier' as const;
  public displayName = 'Prettier';

  public async run(context: ScannerContext): Promise<ScannerStatusResult> {
    const startTime = Date.now();
    const targetFiles = (context.targetFiles || []).filter((f) =>
      /\.(js|jsx|ts|tsx|json|css|scss|md|yaml|yml)$/.test(f)
    );

    if (context.stagedOnly && targetFiles.length === 0) {
      return createScannerResult({
        source: this.id,
        displayName: this.displayName,
        findings: [],
        durationMs: Date.now() - startTime,
        skipped: true,
        skipReason: 'No staged formattable files',
      });
    }

    const findings: UnifiedFinding[] = [];
    const rootDir = context.rootDir;

    try {
      const fileArgs =
        targetFiles.length > 0
          ? targetFiles.map((f) => `"${f}"`).join(' ')
          : '.';

      execSync(`npx prettier --check ${fileArgs}`, {
        cwd: rootDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        encoding: 'utf-8',
      });
    } catch (err: any) {
      const output = `${err.stdout || ''}\n${err.stderr || ''}`;
      const lines = output.split(/\r?\n/);

      for (const line of lines) {
        const clean = line
          .replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '')
          .replace(/^\[(warn|error|info)\]\s*/i, '')
          .trim();

        if (
          clean &&
          !clean.startsWith('Checking formatting') &&
          !clean.startsWith('Code style issues found') &&
          !clean.startsWith('Forgot to run Prettier') &&
          !clean.includes(' ') &&
          /\.[a-z0-9]+$/i.test(clean)
        ) {
          findings.push(
            createUnifiedFinding({
              ruleId: 'prettier/formatting',
              severity: 'INFO',
              category: 'formatting',
              file: clean,
              message: `File is not formatted according to Prettier rules.`,
              source: 'prettier',
              remediation: `Run 'npx prettier --write ${clean}' to auto-format.`,
              rootDir,
            })
          );
        }
      }
    }

    return createScannerResult({
      source: this.id,
      displayName: this.displayName,
      findings,
      durationMs: Date.now() - startTime,
    });
  }
}
