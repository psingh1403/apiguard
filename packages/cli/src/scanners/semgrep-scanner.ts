import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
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

interface SastRule {
  id: string;
  severity: FindingSeverity;
  category: 'security' | 'sast';
  name: string;
  message: string;
  pattern: RegExp;
  remediation: string;
  fileExtensions?: string[];
}

const BUILTIN_SAST_RULES: SastRule[] = [
  {
    id: 'apiguard.sast.sql-injection',
    severity: 'HIGH',
    category: 'security',
    name: 'SQL Injection via String Concatenation',
    message: 'Detected direct string interpolation or concatenation in raw database query.',
    pattern: /(query|execute)\s*\(\s*`\s*(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER)\b.*?\$\{[^}]+\}/i,
    remediation: 'Use parameterized queries ($1, $2) or query builder/ORM bindings instead of raw string templates.',
    fileExtensions: ['.ts', '.js', '.tsx', '.jsx'],
  },
  {
    id: 'apiguard.sast.eval-injection',
    severity: 'CRITICAL',
    category: 'security',
    name: 'Dangerous Dynamic Code Execution',
    message: 'Use of eval() or new Function() allows arbitrary code execution.',
    pattern: /\b(eval|new\s+Function)\s*\(/,
    remediation: 'Avoid eval() and Function constructors. Use safe JSON.parse or strict parsers.',
    fileExtensions: ['.ts', '.js', '.tsx', '.jsx'],
  },
  {
    id: 'apiguard.sast.command-injection',
    severity: 'CRITICAL',
    category: 'security',
    name: 'Unsafe Subprocess Command Execution',
    message: 'Direct invocation of child_process.exec() with string concatenation can lead to shell command injection.',
    pattern: /\bchild_process\s*\.\s*exec\s*\(\s*`[^`]*\$\{/,
    remediation: 'Use execFile or spawn with an explicit arguments array instead of shell execution with string interpolation.',
    fileExtensions: ['.ts', '.js'],
  },
  {
    id: 'apiguard.sast.insecure-crypto-hash',
    severity: 'MEDIUM',
    category: 'security',
    name: 'Insecure Cryptographic Hash Algorithm',
    message: 'MD5 and SHA1 are cryptographically broken and should not be used for security purposes.',
    pattern: /createHash\s*\(\s*['"](md5|sha1)['"]\s*\)/i,
    remediation: 'Use SHA-256 (sha256), SHA-512, or bcrypt/argon2 for password hashing.',
    fileExtensions: ['.ts', '.js'],
  },
  {
    id: 'apiguard.sast.prototype-pollution',
    severity: 'HIGH',
    category: 'security',
    name: 'Prototype Pollution Vulnerability',
    message: 'Direct assignment or modification of __proto__ or constructor.prototype.',
    pattern: /(\[?\s*['"]__proto__['"]\s*\]?|constructor\s*\.\s*prototype)/,
    remediation: 'Sanitize object keys or use Map / Object.create(null) to prevent prototype pollution.',
    fileExtensions: ['.ts', '.js', '.tsx', '.jsx'],
  },
  {
    id: 'apiguard.sast.insecure-jwt-none',
    severity: 'CRITICAL',
    category: 'security',
    name: 'Insecure JWT None Algorithm',
    message: 'JWT configured with algorithm "none" bypasses cryptographic token verification.',
    pattern: /algorithms\s*:\s*\[[^\]]*['"]none['"][^\]]*\]/i,
    remediation: 'Ensure JWT verification only allows strong asymmetric or symmetric algorithms (RS256, HS256).',
    fileExtensions: ['.ts', '.js'],
  },
  {
    id: 'apiguard.sast.disabled-tls-check',
    severity: 'CRITICAL',
    category: 'security',
    name: 'Disabled TLS Certificate Validation',
    message: 'Disabling rejectUnauthorized leaves HTTPS connections vulnerable to Man-in-the-Middle (MITM) attacks.',
    pattern: /rejectUnauthorized\s*:\s*false/i,
    remediation: 'Enable SSL/TLS certificate verification in production environments.',
    fileExtensions: ['.ts', '.js'],
  },
  {
    id: 'apiguard.sast.xss-dangerous-html',
    severity: 'MEDIUM',
    category: 'security',
    name: 'Potentially Unsafe DOM Injection',
    message: 'Use of dangerouslySetInnerHTML or unescaped innerHTML can expose the application to Cross-Site Scripting (XSS).',
    pattern: /\bdangerouslySetInnerHTML\s*=\s*\{/,
    remediation: 'Sanitize user HTML inputs with DOMPurify before rendering or use safe React JSX text children.',
    fileExtensions: ['.tsx', '.jsx'],
  },
  {
    id: 'apiguard.sast.timing-attack-token',
    severity: 'LOW',
    category: 'security',
    name: 'Insecure Cryptographic Hash/Signature Comparison',
    message: 'Comparing cryptographic signatures or HMACs using standard equality operators may leak secrets via timing attacks.',
    pattern: /(signature|hmacSignature|authSignature|cryptoHash)\s*===/i,
    remediation: 'Use crypto.timingSafeEqual() for constant-time cryptographic comparison.',
    fileExtensions: ['.ts', '.js'],
  },
];

export class SemgrepScanner implements Scanner {
  public id = 'semgrep' as const;
  public displayName = 'Semgrep';

  public async run(context: ScannerContext): Promise<ScannerStatusResult> {
    const startTime = Date.now();
    const targetFiles = (context.targetFiles || []).filter((f) =>
      /\.(js|jsx|ts|tsx|py|go|java|sql)$/.test(f)
    );

    if (context.stagedOnly && targetFiles.length === 0) {
      return createScannerResult({
        source: this.id,
        displayName: this.displayName,
        findings: [],
        durationMs: Date.now() - startTime,
        skipped: true,
        skipReason: 'No staged source code files',
      });
    }

    const findings: UnifiedFinding[] = [];
    const rootDir = context.rootDir;

    const filesToScan =
      targetFiles.length > 0
        ? targetFiles
        : this.collectSourceFiles(rootDir, context.stagedOnly);

    if (context.stagedOnly && filesToScan.length === 0) {
      return createScannerResult({
        source: this.id,
        displayName: this.displayName,
        findings: [],
        durationMs: Date.now() - startTime,
        skipped: true,
        skipReason: 'No staged source code files',
      });
    }

    const allowedFilesSet = new Set(
      filesToScan.map((f) => path.resolve(rootDir, f).replace(/\\/g, '/').toLowerCase())
    );

    // 1. Try running external semgrep CLI if available
    try {
      const fileArgs = filesToScan.map((f) => `"${f}"`).join(' ');
      const output = execSync(`semgrep scan --json --quiet ${fileArgs}`, {
        cwd: rootDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        encoding: 'utf-8',
        timeout: 15000,
      });

      this.parseSemgrepJson(output, rootDir, findings, allowedFilesSet);
    } catch {
      // Semgrep CLI not installed or failed, fallback to built-in AST/SAST engine
    }

    // 2. Run Built-in APIGuard SAST rules
    for (const relFile of filesToScan) {
      const fullPath = path.resolve(rootDir, relFile);
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        continue;
      }

      const ext = path.extname(relFile);
      const content = fs.readFileSync(fullPath, 'utf-8');
      const lines = content.split(/\r?\n/);

      for (const rule of BUILTIN_SAST_RULES) {
        if (rule.fileExtensions && !rule.fileExtensions.includes(ext)) {
          continue;
        }

        for (let i = 0; i < lines.length; i++) {
          const lineText = lines[i];
          const trimmed = lineText.trim();
          if (
            trimmed.startsWith('//') ||
            trimmed.startsWith('*') ||
            trimmed.startsWith('/*') ||
            trimmed.startsWith('pattern:') ||
            trimmed.startsWith('id:') ||
            trimmed.startsWith('name:') ||
            trimmed.startsWith('message:') ||
            trimmed.startsWith('remediation:')
          ) {
            continue; // Skip comments and rule definitions
          }

          if (rule.pattern.test(lineText)) {
            // Avoid duplicate finding if external semgrep already recorded it
            const col = lineText.search(rule.pattern) + 1;
            const finding = createUnifiedFinding({
              ruleId: rule.id,
              severity: rule.severity,
              category: rule.category,
              file: relFile,
              line: i + 1,
              column: col > 0 ? col : 1,
              message: `${rule.name}: ${rule.message}`,
              source: 'semgrep',
              remediation: rule.remediation,
              rootDir,
            });

            const exists = findings.some((f) => f.fingerprint === finding.fingerprint);
            if (!exists) {
              findings.push(finding);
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

  private parseSemgrepJson(
    jsonStr: string,
    rootDir: string,
    findings: UnifiedFinding[],
    allowedFilesSet?: Set<string>
  ) {
    try {
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed.results)) {
        for (const res of parsed.results) {
          if (res.path) {
            const fileAbs = path.resolve(rootDir, res.path).replace(/\\/g, '/').toLowerCase();
            if (allowedFilesSet && !allowedFilesSet.has(fileAbs)) {
              continue;
            }
          }

          const severity: FindingSeverity =
            res.extra?.severity === 'ERROR'
              ? 'HIGH'
              : res.extra?.severity === 'WARNING'
              ? 'MEDIUM'
              : 'LOW';

          findings.push(
            createUnifiedFinding({
              ruleId: res.check_id || 'semgrep.rule',
              severity,
              category: 'sast',
              file: res.path,
              line: res.start?.line,
              column: res.start?.col,
              message: res.extra?.message || 'Semgrep security finding',
              source: 'semgrep',
              remediation: res.extra?.fix || 'Review and remediate security rule violation.',
              rootDir,
            })
          );
        }
      }
    } catch {
      // Output format mismatch
    }
  }

  private collectSourceFiles(rootDir: string, stagedOnly: boolean): string[] {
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
        } else if (/\.(ts|js|tsx|jsx)$/.test(entry.name)) {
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
