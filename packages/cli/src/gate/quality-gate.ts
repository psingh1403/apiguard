import {
  ApiguardConfig,
  FindingSeverity,
  QualityGateResult,
  QualityGateThresholds,
  UnifiedFinding,
} from '../types/finding.types';
import { countFindingsBySeverity } from '../models/finding';

export function evaluateQualityGate(
  findings: UnifiedFinding[],
  config: ApiguardConfig
): QualityGateResult {
  const counts = countFindingsBySeverity(findings);

  const thresholds: QualityGateThresholds = {
    critical: config.quality_gate.critical ?? 0,
    high: config.quality_gate.high ?? 0,
    medium: config.quality_gate.medium ?? 10,
    low: config.quality_gate.low ?? -1,
    info: config.quality_gate.info ?? -1,
  };

  const violations: Array<{
    severity: FindingSeverity;
    count: number;
    threshold: number;
  }> = [];

  const severities: FindingSeverity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];

  for (const sev of severities) {
    const thresholdKey = sev.toLowerCase() as keyof QualityGateThresholds;
    const maxAllowed = thresholds[thresholdKey];
    const actualCount = counts[sev];

    if (maxAllowed >= 0 && actualCount > maxAllowed) {
      violations.push({
        severity: sev,
        count: actualCount,
        threshold: maxAllowed,
      });
    }
  }

  const passed = violations.length === 0;

  return {
    passed,
    thresholds,
    counts,
    violations,
    totalFindings: findings.length,
  };
}
