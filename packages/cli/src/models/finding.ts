import * as crypto from 'crypto';
import * as path from 'path';
import {
  UnifiedFinding,
  FindingSeverity,
  FindingCategory,
  FindingSource,
} from '../types/finding.types';

export function normalizeFilePath(filePath: string, rootDir: string = process.cwd()): string {
  const relative = path.isAbsolute(filePath)
    ? path.relative(rootDir, filePath)
    : filePath;
  return relative.replace(/\\/g, '/');
}

export function generateFingerprint(
  ruleId: string,
  filePath: string,
  line?: number,
  message?: string
): string {
  const cleanPath = filePath.replace(/\\/g, '/');
  const cleanMsg = (message || '').trim().toLowerCase();
  const raw = `${ruleId}|${cleanPath}|${line ?? 0}|${cleanMsg}`;
  return crypto.createHash('sha256').update(raw).digest('hex').substring(0, 32);
}

export function createUnifiedFinding(params: {
  ruleId: string;
  severity: FindingSeverity;
  category: FindingCategory;
  file: string;
  line?: number;
  column?: number;
  message: string;
  source: FindingSource;
  remediation?: string;
  rootDir?: string;
}): UnifiedFinding {
  const file = normalizeFilePath(params.file, params.rootDir);
  const fingerprint = generateFingerprint(
    params.ruleId,
    file,
    params.line,
    params.message
  );

  return {
    ruleId: params.ruleId,
    severity: params.severity,
    category: params.category,
    file,
    line: params.line,
    column: params.column,
    message: params.message.trim(),
    source: params.source,
    fingerprint,
    remediation: params.remediation,
  };
}

export function countFindingsBySeverity(
  findings: UnifiedFinding[]
): Record<FindingSeverity, number> {
  const counts: Record<FindingSeverity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFO: 0,
  };

  for (const finding of findings) {
    if (counts[finding.severity] !== undefined) {
      counts[finding.severity]++;
    }
  }

  return counts;
}
