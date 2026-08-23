import { evaluateQualityGate } from '../../packages/cli/src/gate/quality-gate';
import { createUnifiedFinding } from '../../packages/cli/src/models/finding';
import { ApiguardConfig, UnifiedFinding } from '../../packages/cli/src/types/finding.types';

describe('Quality Gate Threshold Evaluator', () => {
  const baseConfig: ApiguardConfig = {
    version: '1.0',
    quality_gate: {
      critical: 0,
      high: 0,
      medium: 5,
      low: -1,
      info: -1,
    },
    scanners: {},
  };

  it('should PASS when there are zero findings', () => {
    const findings: UnifiedFinding[] = [];
    const result = evaluateQualityGate(findings, baseConfig);

    expect(result.passed).toBe(true);
    expect(result.violations.length).toBe(0);
    expect(result.totalFindings).toBe(0);
  });

  it('should PASS when findings are below the configured thresholds', () => {
    const findings: UnifiedFinding[] = [
      createUnifiedFinding({
        ruleId: 'r1',
        severity: 'MEDIUM',
        category: 'lint',
        file: 'test.ts',
        message: 'warning 1',
        source: 'eslint',
      }),
      createUnifiedFinding({
        ruleId: 'r2',
        severity: 'MEDIUM',
        category: 'lint',
        file: 'test.ts',
        message: 'warning 2',
        source: 'eslint',
      }),
      createUnifiedFinding({
        ruleId: 'r3',
        severity: 'LOW',
        category: 'formatting',
        file: 'test.ts',
        message: 'formatting',
        source: 'prettier',
      }),
    ];

    const result = evaluateQualityGate(findings, baseConfig);
    expect(result.passed).toBe(true);
    expect(result.counts.MEDIUM).toBe(2);
    expect(result.violations.length).toBe(0);
  });

  it('should FAIL when 1 CRITICAL finding is present (threshold 0)', () => {
    const findings: UnifiedFinding[] = [
      createUnifiedFinding({
        ruleId: 'apiguard.secret.aws-key',
        severity: 'CRITICAL',
        category: 'secret',
        file: 'src/config.ts',
        message: 'AWS Key leaked',
        source: 'gitleaks',
      }),
    ];

    const result = evaluateQualityGate(findings, baseConfig);
    expect(result.passed).toBe(false);
    expect(result.violations.length).toBe(1);
    expect(result.violations[0].severity).toBe('CRITICAL');
    expect(result.violations[0].count).toBe(1);
    expect(result.violations[0].threshold).toBe(0);
  });

  it('should FAIL when 1 HIGH finding is present (threshold 0)', () => {
    const findings: UnifiedFinding[] = [
      createUnifiedFinding({
        ruleId: 'apiguard.sast.sql-injection',
        severity: 'HIGH',
        category: 'sast',
        file: 'src/db.ts',
        message: 'SQL injection',
        source: 'semgrep',
      }),
    ];

    const result = evaluateQualityGate(findings, baseConfig);
    expect(result.passed).toBe(false);
    expect(result.violations.length).toBe(1);
    expect(result.violations[0].severity).toBe('HIGH');
  });

  it('should FAIL when MEDIUM findings exceed allowed threshold', () => {
    const findings: UnifiedFinding[] = Array.from({ length: 6 }).map((_, i) =>
      createUnifiedFinding({
        ruleId: `rule-${i}`,
        severity: 'MEDIUM',
        category: 'lint',
        file: 'src/app.ts',
        message: `lint error ${i}`,
        source: 'eslint',
      })
    );

    const result = evaluateQualityGate(findings, baseConfig);
    expect(result.passed).toBe(false);
    expect(result.violations.length).toBe(1);
    expect(result.violations[0].severity).toBe('MEDIUM');
    expect(result.violations[0].count).toBe(6);
    expect(result.violations[0].threshold).toBe(5);
  });
});
