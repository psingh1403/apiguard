// ==========================================
// APIGuard - Static Analysis & Unified Finding Types
// ==========================================

export type FindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export type FindingCategory =
  | 'security'
  | 'secret'
  | 'type-check'
  | 'lint'
  | 'formatting'
  | 'dependency'
  | 'sast';

export type FindingSource =
  | 'typescript'
  | 'eslint'
  | 'prettier'
  | 'semgrep'
  | 'gitleaks'
  | 'dependency';

export interface UnifiedFinding {
  ruleId: string;
  severity: FindingSeverity;
  category: FindingCategory;
  file: string;
  line?: number;
  column?: number;
  message: string;
  source: FindingSource;
  fingerprint: string;
  remediation?: string;
}

export interface ScannerStatusResult {
  source: FindingSource;
  displayName: string;
  passed: boolean;
  summary: string;
  findings: UnifiedFinding[];
  durationMs: number;
  skipped?: boolean;
  skipReason?: string;
}

export interface QualityGateThresholds {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

export interface QualityGateResult {
  passed: boolean;
  thresholds: QualityGateThresholds;
  counts: Record<FindingSeverity, number>;
  violations: Array<{
    severity: FindingSeverity;
    count: number;
    threshold: number;
  }>;
  totalFindings: number;
}

export interface ScannerConfig {
  enabled: boolean;
  [key: string]: unknown;
}

export interface ApiguardConfig {
  version: string;
  quality_gate: {
    critical: number;
    high: number;
    medium: number;
    low?: number;
    info?: number;
  };
  scanners: {
    typescript?: ScannerConfig;
    eslint?: ScannerConfig;
    prettier?: ScannerConfig;
    semgrep?: ScannerConfig;
    secrets?: ScannerConfig;
    dependencies?: ScannerConfig;
  };
  ignore_patterns?: string[];
  include_patterns?: string[];
}

export interface ScanOptions {
  staged?: boolean;
  files?: string[];
  configPath?: string;
  format?: 'table' | 'json' | 'unified';
  verbose?: boolean;
}
