import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import {
  Scanner,
  ScannerContext,
  createScannerResult,
} from './base-scanner';
import { ScannerStatusResult, UnifiedFinding } from '../types/finding.types';
import { createUnifiedFinding } from '../models/finding';

interface SecretRule {
  id: string;
  name: string;
  pattern: RegExp;
  remediation: string;
}

const BUILTIN_SECRET_RULES: SecretRule[] = [
  {
    id: 'apiguard.secret.aws-access-key',
    name: 'AWS Access Key ID',
    pattern: /\b(AKIA|ABIA|ACCA|ASIA)[0-9A-Z]{16}\b/,
    remediation: 'Revoke this AWS Access Key immediately and store it securely in environment variables or AWS Secrets Manager.',
  },
  {
    id: 'apiguard.secret.private-key',
    name: 'Private Cryptographic Key',
    pattern: /-----BEGIN\s+(RSA|OPENSSH|DSA|EC|PGP)?\s*PRIVATE\s+KEY-----/,
    remediation: 'Never commit private keys to version control. Use secure secret management or vault storage.',
  },
  {
    id: 'apiguard.secret.github-token',
    name: 'GitHub Personal Access Token',
    pattern: /\b(ghp|gho|ghu|ghs|ghr|github_pat)_[a-zA-Z0-9_]{36,255}\b/,
    remediation: 'Revoke and rotate the exposed GitHub token immediately in your GitHub developer settings.',
  },
  {
    id: 'apiguard.secret.database-url',
    name: 'Database Connection String with Credentials',
    pattern: /\b(postgres|postgresql|mysql|mongodb|redis):\/\/[^:\s"\/]+:[^@\s"\/]+@[a-zA-Z0-9_\-\.]+(:[0-9]{2,5})?(\/[^\s"']*)?\b/,
    remediation: 'Inject database credentials via runtime environment variables instead of hardcoding connection strings in source code.',
  },
  {
    id: 'apiguard.secret.stripe-api-key',
    name: 'Stripe Live Secret Key',
    pattern: /\b(sk_live|rk_live)_[0-9a-zA-Z]{24,99}\b/,
    remediation: 'Roll the Stripe secret key in your Stripe dashboard and inject via environment variables.',
  },
  {
    id: 'apiguard.secret.slack-token',
    name: 'Slack OAuth / Bot Token',
    pattern: /\bxox[baprs]-[0-9a-zA-Z]{10,48}\b/,
    remediation: 'Revoke the exposed Slack token in your Slack App management portal.',
  },
  {
    id: 'apiguard.secret.sendgrid-api-key',
    name: 'SendGrid API Key',
    pattern: /\bSG\.[a-zA-Z0-9_\-\.]{22,64}\.[a-zA-Z0-9_\-\.]{43,64}\b/,
    remediation: 'Rotate SendGrid API key and remove hardcoded tokens.',
  },
  {
    id: 'apiguard.secret.openai-api-key',
    name: 'OpenAI API Secret Key',
    pattern: /\bsk-[a-zA-Z0-9]{32,64}\b/,
    remediation: 'Revoke the OpenAI key from platform.openai.com/api-keys.',
  },
  {
    id: 'apiguard.secret.hardcoded-jwt-secret',
    name: 'Hardcoded JWT Secret',
    pattern: /(jwtSecret|JWT_SECRET|jwt_secret)\s*[:=]\s*['"][a-zA-Z0-9!@#$%^&*()_+=\-]{12,}['"]/,
    remediation: 'Load JWT signing secrets exclusively from secure environment variables.',
  },
];

const SAFE_PLACEHOLDERS = [
  'your-secret-key',
  'change_me',
  'changeme',
  'placeholder',
  'example',
  'dummy_key',
  'xxxx',
  'yyyy',
  '000000000000',
];

export class GitleaksScanner implements Scanner {
  public id = 'gitleaks' as const;
  public displayName = 'Secrets';

  public async run(context: ScannerContext): Promise<ScannerStatusResult> {
    const startTime = Date.now();
    const findings: UnifiedFinding[] = [];
    const rootDir = context.rootDir;

    const filesToScan =
      context.targetFiles && context.targetFiles.length > 0
        ? context.targetFiles
        : this.collectFiles(rootDir, context.stagedOnly);

    if (context.stagedOnly && filesToScan.length === 0) {
      return createScannerResult({
        source: this.id,
        displayName: this.displayName,
        findings: [],
        durationMs: Date.now() - startTime,
        skipped: true,
        skipReason: 'No relevant staged files',
      });
    }

    const allowedFilesSet = new Set(
      filesToScan.map((f) => path.resolve(rootDir, f).replace(/\\/g, '/').toLowerCase())
    );

    // 1. Try running external gitleaks if available
    try {
      const output = execSync('gitleaks detect --no-git --report-format json', {
        cwd: rootDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        encoding: 'utf-8',
        timeout: 10000,
      });
      this.parseGitleaksJson(output, rootDir, findings, allowedFilesSet);
    } catch {
      // Gitleaks CLI not installed, use built-in secrets engine
    }

    // 2. Built-in high-confidence secret scanner
    for (const relFile of filesToScan) {
      if (
        relFile.includes('node_modules') ||
        relFile.includes('dist') ||
        relFile.endsWith('.lock') ||
        relFile.endsWith('-lock.yaml') ||
        relFile.endsWith('.map') ||
        relFile.endsWith('.env.example')
      ) {
        continue;
      }

      const fullPath = path.resolve(rootDir, relFile);
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        continue;
      }

      const content = fs.readFileSync(fullPath, 'utf-8');
      const lines = content.split(/\r?\n/);

      for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const lineText = lines[lineIndex];
        const trimmed = lineText.trim();
        if (
          trimmed.startsWith('//') ||
          trimmed.startsWith('*') ||
          trimmed.startsWith('/*') ||
          trimmed.startsWith('pattern:') ||
          trimmed.startsWith('id:') ||
          trimmed.startsWith('name:') ||
          trimmed.startsWith('remediation:')
        ) {
          continue; // Skip comments and rule definitions
        }

        for (const rule of BUILTIN_SECRET_RULES) {
          const match = lineText.match(rule.pattern);
          if (match) {
            const secretValue = match[0];
            const isPlaceholder = SAFE_PLACEHOLDERS.some((ph) =>
              secretValue.toLowerCase().includes(ph)
            );

            if (!isPlaceholder) {
              const col = lineText.indexOf(secretValue) + 1;
              const masked =
                secretValue.length > 8
                  ? `${secretValue.substring(0, 4)}...${secretValue.substring(secretValue.length - 4)}`
                  : '***';

              const finding = createUnifiedFinding({
                ruleId: rule.id,
                severity: 'CRITICAL',
                category: 'secret',
                file: relFile,
                line: lineIndex + 1,
                column: col > 0 ? col : 1,
                message: `${rule.name} detected: ${masked}`,
                source: 'gitleaks',
                remediation: rule.remediation,
                rootDir,
              });

              if (!findings.some((f) => f.fingerprint === finding.fingerprint)) {
                findings.push(finding);
              }
            }
          }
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

  private parseGitleaksJson(
    jsonStr: string,
    rootDir: string,
    findings: UnifiedFinding[],
    allowedFilesSet?: Set<string>
  ) {
    try {
      const parsed: Array<{
        Description?: string;
        RuleID?: string;
        File?: string;
        StartLine?: number;
        StartColumn?: number;
        Secret?: string;
      }> = JSON.parse(jsonStr);

      for (const item of parsed) {
        if (item.File) {
          const fileAbs = path.resolve(rootDir, item.File).replace(/\\/g, '/').toLowerCase();
          if (allowedFilesSet && !allowedFilesSet.has(fileAbs)) {
            continue;
          }

          findings.push(
            createUnifiedFinding({
              ruleId: item.RuleID || 'gitleaks.secret',
              severity: 'CRITICAL',
              category: 'secret',
              file: item.File,
              line: item.StartLine,
              column: item.StartColumn,
              message: item.Description || 'Secret detected by Gitleaks',
              source: 'gitleaks',
              remediation: 'Remove leaked secret from git history and rotate the credential immediately.',
              rootDir,
            })
          );
        }
      }
    } catch {}
  }

  private collectFiles(rootDir: string, stagedOnly: boolean): string[] {
    if (stagedOnly) return [];
    const results: string[] = [];
    const walk = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (
          entry.name === 'node_modules' ||
          entry.name === 'dist' ||
          entry.name === '.git' ||
          entry.name === '.turbo'
        ) {
          continue;
        }
        if (entry.isDirectory()) {
          walk(full);
        } else {
          results.push(path.relative(rootDir, full).replace(/\\/g, '/'));
        }
      }
    };
    try {
      walk(rootDir);
    } catch {}
    return results;
  }
}
