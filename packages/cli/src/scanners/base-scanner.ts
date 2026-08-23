import {
  FindingSource,
  ScannerStatusResult,
  UnifiedFinding,
} from '../types/finding.types';

export interface ScannerContext {
  rootDir: string;
  stagedOnly: boolean;
  targetFiles?: string[];
  config?: Record<string, unknown>;
  verbose?: boolean;
}

export interface Scanner {
  id: FindingSource;
  displayName: string;
  run(context: ScannerContext): Promise<ScannerStatusResult>;
}

export function createScannerResult(params: {
  source: FindingSource;
  displayName: string;
  findings: UnifiedFinding[];
  durationMs: number;
  skipped?: boolean;
  skipReason?: string;
}): ScannerStatusResult {
  const isPassed = params.findings.length === 0;
  let summary = 'PASS';
  if (!isPassed) {
    const criticalCount = params.findings.filter((f) => f.severity === 'CRITICAL').length;
    const highCount = params.findings.filter((f) => f.severity === 'HIGH').length;
    const mediumCount = params.findings.filter((f) => f.severity === 'MEDIUM').length;
    const lowCount = params.findings.filter((f) => f.severity === 'LOW').length;

    const parts: string[] = [];
    if (criticalCount > 0) parts.push(`${criticalCount} CRITICAL`);
    if (highCount > 0) parts.push(`${highCount} HIGH`);
    if (mediumCount > 0) parts.push(`${mediumCount} MEDIUM`);
    if (lowCount > 0) parts.push(`${lowCount} LOW`);

    summary = parts.join(', ') || `${params.findings.length} findings`;
  } else if (params.skipped) {
    summary = `SKIPPED (${params.skipReason || 'no relevant files'})`;
  }

  return {
    source: params.source,
    displayName: params.displayName,
    passed: isPassed,
    summary,
    findings: params.findings,
    durationMs: params.durationMs,
    skipped: params.skipped,
    skipReason: params.skipReason,
  };
}
