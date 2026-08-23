import {
  createUnifiedFinding,
  generateFingerprint,
  countFindingsBySeverity,
  normalizeFilePath,
} from '../../packages/cli/src/models/finding';
import { UnifiedFinding } from '../../packages/cli/src/types/finding.types';

describe('Unified Finding Model & Utilities', () => {
  it('should normalize file paths to standard forward slashes', () => {
    const p1 = normalizeFilePath('services\\user-service\\src\\user.ts', 'c:/pushpendra/apiguard');
    expect(p1).toBe('services/user-service/src/user.ts');
  });

  it('should generate deterministic fingerprints for identical findings', () => {
    const fp1 = generateFingerprint(
      'apiguard.sast.sql-injection',
      'services/user-service/src/repo.ts',
      42,
      'SQL Injection detected'
    );
    const fp2 = generateFingerprint(
      'apiguard.sast.sql-injection',
      'services/user-service/src/repo.ts',
      42,
      'SQL Injection detected'
    );
    const fp3 = generateFingerprint(
      'apiguard.sast.sql-injection',
      'services/user-service/src/repo.ts',
      43,
      'SQL Injection detected'
    );

    expect(fp1).toBe(fp2);
    expect(fp1).not.toBe(fp3);
    expect(typeof fp1).toBe('string');
    expect(fp1.length).toBe(32);
  });

  it('should create valid UnifiedFinding objects with all required fields', () => {
    const finding = createUnifiedFinding({
      ruleId: 'apiguard.secret.aws-key',
      severity: 'CRITICAL',
      category: 'secret',
      file: 'config/aws.ts',
      line: 10,
      column: 15,
      message: 'AWS Access Key detected',
      source: 'gitleaks',
      remediation: 'Use AWS Secrets Manager',
    });

    expect(finding.ruleId).toBe('apiguard.secret.aws-key');
    expect(finding.severity).toBe('CRITICAL');
    expect(finding.category).toBe('secret');
    expect(finding.file).toBe('config/aws.ts');
    expect(finding.line).toBe(10);
    expect(finding.column).toBe(15);
    expect(finding.message).toBe('AWS Access Key detected');
    expect(finding.source).toBe('gitleaks');
    expect(finding.fingerprint).toBeDefined();
    expect(finding.remediation).toBe('Use AWS Secrets Manager');
  });

  it('should accurately count findings across all severity levels', () => {
    const findings: UnifiedFinding[] = [
      createUnifiedFinding({
        ruleId: 'r1',
        severity: 'CRITICAL',
        category: 'secret',
        file: 'a.ts',
        message: 'm1',
        source: 'gitleaks',
      }),
      createUnifiedFinding({
        ruleId: 'r2',
        severity: 'HIGH',
        category: 'sast',
        file: 'b.ts',
        message: 'm2',
        source: 'semgrep',
      }),
      createUnifiedFinding({
        ruleId: 'r3',
        severity: 'HIGH',
        category: 'type-check',
        file: 'c.ts',
        message: 'm3',
        source: 'typescript',
      }),
      createUnifiedFinding({
        ruleId: 'r4',
        severity: 'MEDIUM',
        category: 'lint',
        file: 'd.ts',
        message: 'm4',
        source: 'eslint',
      }),
      createUnifiedFinding({
        ruleId: 'r5',
        severity: 'LOW',
        category: 'formatting',
        file: 'e.ts',
        message: 'm5',
        source: 'prettier',
      }),
      createUnifiedFinding({
        ruleId: 'r6',
        severity: 'INFO',
        category: 'formatting',
        file: 'f.ts',
        message: 'm6',
        source: 'prettier',
      }),
    ];

    const counts = countFindingsBySeverity(findings);
    expect(counts.CRITICAL).toBe(1);
    expect(counts.HIGH).toBe(2);
    expect(counts.MEDIUM).toBe(1);
    expect(counts.LOW).toBe(1);
    expect(counts.INFO).toBe(1);
  });
});
