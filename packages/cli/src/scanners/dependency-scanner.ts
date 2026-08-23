import { execSync } from 'child_process';
import {
  Scanner,
  ScannerContext,
  createScannerResult,
} from './base-scanner';
import {
  ScannerStatusResult,
  UnifiedFinding,
  FindingSeverity,
} from '../types/finding.types';
import { createUnifiedFinding } from '../models/finding';

export class DependencyScanner implements Scanner {
  public id = 'dependency' as const;
  public displayName = 'Dependencies';

  public async run(context: ScannerContext): Promise<ScannerStatusResult> {
    const startTime = Date.now();
    const manifestFiles = (context.targetFiles || []).filter((f) =>
      /(package\.json|pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/.test(f)
    );

    if (context.stagedOnly && manifestFiles.length === 0) {
      return createScannerResult({
        source: this.id,
        displayName: this.displayName,
        findings: [],
        durationMs: Date.now() - startTime,
        skipped: true,
        skipReason: 'No dependency files staged',
      });
    }

    const findings: UnifiedFinding[] = [];
    const rootDir = context.rootDir;

    // Run pnpm audit --json or npm audit --json
    try {
      const output = execSync('npm audit --json', {
        cwd: rootDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        encoding: 'utf-8',
        timeout: 20000,
      });

      this.parseAuditJson(output, rootDir, findings);
    } catch (err: any) {
      const stdout = (err.stdout || '').toString();
      if (stdout.trim().startsWith('{')) {
        this.parseAuditJson(stdout, rootDir, findings);
      }
    }

    return createScannerResult({
      source: this.id,
      displayName: this.displayName,
      findings,
      durationMs: Date.now() - startTime,
    });
  }

  private parseAuditJson(
    jsonStr: string,
    rootDir: string,
    findings: UnifiedFinding[]
  ) {
    try {
      const parsed = JSON.parse(jsonStr);

      // npm audit v7+ format: vulnerabilities object
      if (parsed.vulnerabilities) {
        for (const [pkgName, vuln] of Object.entries<any>(parsed.vulnerabilities)) {
          const rawSeverity = (vuln.severity || 'low').toUpperCase();
          const severity: FindingSeverity =
            rawSeverity === 'CRITICAL'
              ? 'CRITICAL'
              : rawSeverity === 'HIGH'
              ? 'HIGH'
              : rawSeverity === 'MODERATE' || rawSeverity === 'MEDIUM'
              ? 'MEDIUM'
              : 'LOW';

          const viaTitle =
            Array.isArray(vuln.via) && vuln.via.length > 0 && typeof vuln.via[0] === 'object'
              ? vuln.via[0].title
              : `Vulnerability in ${pkgName}`;

          const url =
            Array.isArray(vuln.via) && vuln.via.length > 0 && typeof vuln.via[0] === 'object'
              ? vuln.via[0].url
              : '';

          findings.push(
            createUnifiedFinding({
              ruleId: `cve/${pkgName}`,
              severity,
              category: 'dependency',
              file: 'package.json',
              message: `${pkgName}: ${viaTitle} (vulnerable: ${vuln.range || 'all'})`,
              source: 'dependency',
              remediation: url
                ? `Update ${pkgName}. Reference: ${url}`
                : `Run 'npm update ${pkgName}' or 'pnpm update ${pkgName}' to resolve advisory.`,
              rootDir,
            })
          );
        }
      } else if (parsed.advisories) {
        // npm audit v6 format
        for (const [id, adv] of Object.entries<any>(parsed.advisories)) {
          const rawSeverity = (adv.severity || 'low').toUpperCase();
          const severity: FindingSeverity =
            rawSeverity === 'CRITICAL'
              ? 'CRITICAL'
              : rawSeverity === 'HIGH'
              ? 'HIGH'
              : rawSeverity === 'MODERATE'
              ? 'MEDIUM'
              : 'LOW';

          findings.push(
            createUnifiedFinding({
              ruleId: `advisory/${adv.module_name || id}`,
              severity,
              category: 'dependency',
              file: 'package.json',
              message: `${adv.module_name}: ${adv.title}`,
              source: 'dependency',
              remediation: adv.recommendation || 'Update vulnerable package.',
              rootDir,
            })
          );
        }
      }
    } catch {
      // Ignored if JSON parsing fails
    }
  }
}
