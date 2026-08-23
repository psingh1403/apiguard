import { execSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import {
  Scanner,
  ScannerContext,
  createScannerResult,
} from './base-scanner';
import { ScannerStatusResult, UnifiedFinding } from '../types/finding.types';
import { createUnifiedFinding } from '../models/finding';

export class TypeScriptScanner implements Scanner {
  public id = 'typescript' as const;
  public displayName = 'TypeScript';

  public async run(context: ScannerContext): Promise<ScannerStatusResult> {
    const startTime = Date.now();
    const tsFiles = (context.targetFiles || []).filter((f) =>
      /\.(ts|tsx|mts|cts)$/.test(f)
    );

    if (context.stagedOnly && tsFiles.length === 0) {
      return createScannerResult({
        source: this.id,
        displayName: this.displayName,
        findings: [],
        durationMs: Date.now() - startTime,
        skipped: true,
        skipReason: 'No staged TypeScript files',
      });
    }

    const findings: UnifiedFinding[] = [];
    const rootDir = context.rootDir;

    // Run tsc --noEmit (or project reference check)
    try {
      // Look for tsconfig in root or workspace
      const tsconfigPath = path.join(rootDir, 'tsconfig.base.json');
      const cmd = fs.existsSync(tsconfigPath)
        ? `npx tsc --noEmit -p tsconfig.base.json`
        : `npx tsc --noEmit`;

      execSync(cmd, {
        cwd: rootDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        encoding: 'utf-8',
      });
    } catch (err: any) {
      const stdout = (err.stdout || '').toString();
      const stderr = (err.stderr || '').toString();
      const combinedOutput = `${stdout}\n${stderr}`;

      const parsedFindings = this.parseTscOutput(combinedOutput, rootDir);

      // If staged only, filter diagnostics to staged files
      if (context.stagedOnly && tsFiles.length > 0) {
        const stagedNormalized = new Set(
          tsFiles.map((f) => path.resolve(rootDir, f).replace(/\\/g, '/').toLowerCase())
        );

        for (const finding of parsedFindings) {
          const findingAbs = path.resolve(rootDir, finding.file).replace(/\\/g, '/').toLowerCase();
          if (stagedNormalized.has(findingAbs)) {
            findings.push(finding);
          }
        }
      } else {
        findings.push(...parsedFindings);
      }
    }

    return createScannerResult({
      source: this.id,
      displayName: this.displayName,
      findings,
      durationMs: Date.now() - startTime,
    });
  }

  private parseTscOutput(output: string, rootDir: string): UnifiedFinding[] {
    const findings: UnifiedFinding[] = [];
    const lines = output.split(/\r?\n/);
    // Format: filepath(line,col): error TSxxxx: message
    const errorRegex = /^(.+?)\((\d+),(\d+)\):\s+(error|warning)\s+(TS\d+):\s+(.+)$/;

    for (const line of lines) {
      const match = line.match(errorRegex);
      if (match) {
        const [, filePath, lineStr, colStr, severityType, ruleCode, message] = match;
        const lineNum = parseInt(lineStr, 10);
        const colNum = parseInt(colStr, 10);
        const severity = severityType === 'error' ? 'HIGH' : 'MEDIUM';

        findings.push(
          createUnifiedFinding({
            ruleId: ruleCode,
            severity,
            category: 'type-check',
            file: filePath.trim(),
            line: lineNum,
            column: colNum,
            message: message.trim(),
            source: 'typescript',
            remediation: `Fix type diagnostic ${ruleCode}: ${message.trim()}`,
            rootDir,
          })
        );
      }
    }

    return findings;
  }
}
