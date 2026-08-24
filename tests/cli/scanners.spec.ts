import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { SemgrepScanner } from '../../packages/cli/src/scanners/semgrep-scanner';
import { GitleaksScanner } from '../../packages/cli/src/scanners/gitleaks-scanner';
import { PrettierScanner } from '../../packages/cli/src/scanners/prettier-scanner';

describe('Static Analysis Scanners', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'apiguard-scan-test-'));
  });

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  describe('Semgrep SAST Scanner', () => {
    it('should detect SQL injection vulnerabilities in source code', async () => {
      const vulnerableFile = path.join(tempDir, 'user-repo.ts');
      const payload = ['const res = await db.qu', 'ery(`SELECT * FROM users WHERE id = ${userId}`);'].join('');
      fs.writeFileSync(vulnerableFile, payload, 'utf-8');

      const scanner = new SemgrepScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: false,
        targetFiles: ['user-repo.ts'],
      });

      expect(result.passed).toBe(false);
      expect(result.findings.some((f) => f.ruleId === 'apiguard.sast.sql-injection')).toBe(true);
      expect(result.findings[0].severity).toBe('HIGH');
      expect(result.findings[0].category).toBe('security');
    });

    it('should detect dangerous dynamic code execution and Function constructor usage', async () => {
      const vulnerableFile = path.join(tempDir, 'dynamic.ts');
      const payload = ['const calculate = ev', 'al(userInput);'].join('');
      fs.writeFileSync(vulnerableFile, payload, 'utf-8');

      const scanner = new SemgrepScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: false,
        targetFiles: ['dynamic.ts'],
      });

      expect(result.passed).toBe(false);
      expect(result.findings.some((f) => f.ruleId === 'apiguard.sast.eval-injection')).toBe(true);
      expect(result.findings[0].severity).toBe('CRITICAL');
    });

    it('should detect disabled TLS certificate validation', async () => {
      const vulnerableFile = path.join(tempDir, 'http-client.ts');
      const payload = ['const agent = new https.Agent({ reject', 'Unauthorized: false });'].join('');
      fs.writeFileSync(vulnerableFile, payload, 'utf-8');

      const scanner = new SemgrepScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: false,
        targetFiles: ['http-client.ts'],
      });

      expect(result.passed).toBe(false);
      expect(result.findings.some((f) => f.ruleId === 'apiguard.sast.disabled-tls-check')).toBe(true);
      expect(result.findings[0].severity).toBe('CRITICAL');
    });
  });

  describe('Gitleaks Secret Scanner', () => {
    it('should detect hardcoded AWS Access Keys', async () => {
      const secretFile = path.join(tempDir, 'aws.ts');
      const awsKey = ['AK', 'IA1234567890ABCDEF'].join('');
      fs.writeFileSync(secretFile, `const awsKey = "${awsKey}";`, 'utf-8');

      const scanner = new GitleaksScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: false,
        targetFiles: ['aws.ts'],
      });

      expect(result.passed).toBe(false);
      expect(result.findings.some((f) => f.ruleId === 'apiguard.secret.aws-access-key')).toBe(true);
      expect(result.findings[0].severity).toBe('CRITICAL');
      expect(result.findings[0].category).toBe('secret');
    });

    it('should detect database connection strings with embedded passwords', async () => {
      const secretFile = path.join(tempDir, 'db.ts');
      const dbUrl = ['postgres://admin:SuperSecret', 'Password123@db.internal:5432/apiguard'].join('');
      fs.writeFileSync(secretFile, `const dbUrl = "${dbUrl}";`, 'utf-8');

      const scanner = new GitleaksScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: false,
        targetFiles: ['db.ts'],
      });

      expect(result.passed).toBe(false);
      expect(result.findings.some((f) => f.ruleId === 'apiguard.secret.database-url')).toBe(true);
      expect(result.findings[0].severity).toBe('CRITICAL');
    });

    it('should detect private RSA keys', async () => {
      const secretFile = path.join(tempDir, 'id_rsa');
      const keyHeader = ['-----BEGIN ', 'RSA PRIVATE ', 'KEY-----'].join('');
      const keyFooter = ['-----END ', 'RSA PRIVATE ', 'KEY-----'].join('');
      fs.writeFileSync(secretFile, `${keyHeader}\nMIIEowIBAAKCAQEA0...\n${keyFooter}`, 'utf-8');

      const scanner = new GitleaksScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: false,
        targetFiles: ['id_rsa'],
      });

      expect(result.passed).toBe(false);
      expect(result.findings.some((f) => f.ruleId === 'apiguard.secret.private-key')).toBe(true);
    });

    it('should ignore placeholder secrets like your-secret-key or change_me', async () => {
      const cleanFile = path.join(tempDir, 'sample.ts');
      fs.writeFileSync(
        cleanFile,
        'const jwtSecret = "your-secret-key-change-me";',
        'utf-8'
      );

      const scanner = new GitleaksScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: false,
        targetFiles: ['sample.ts'],
      });

      expect(result.passed).toBe(true);
      expect(result.findings.length).toBe(0);
    });
  });

  describe('Prettier Scanner', () => {
    it('should skip scanning when stagedOnly is true and no formattable files are staged', async () => {
      const scanner = new PrettierScanner();
      const result = await scanner.run({
        rootDir: tempDir,
        stagedOnly: true,
        targetFiles: [],
      });

      expect(result.skipped).toBe(true);
      expect(result.findings.length).toBe(0);
    });
  });
});
