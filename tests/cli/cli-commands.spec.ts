import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { ApiguardCli } from '../../packages/cli/src/cli';
import { DEFAULT_CONFIG_FILENAME } from '../../packages/cli/src/config/config';

describe('APIGuard CLI Commands Integration', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'apiguard-cli-test-'));
    // Setup mock .git directory
    fs.mkdirSync(path.join(tempDir, '.git', 'hooks'), { recursive: true });
  });

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  describe('apiguard init', () => {
    it('should generate .apiguardrc.yaml and pre-commit hook in .git/hooks', async () => {
      const cli = new ApiguardCli(tempDir);
      const exitCode = await cli.init();

      expect(exitCode).toBe(0);

      const configFile = path.join(tempDir, DEFAULT_CONFIG_FILENAME);
      expect(fs.existsSync(configFile)).toBe(true);

      const configContent = fs.readFileSync(configFile, 'utf-8');
      expect(configContent).toContain('quality_gate:');
      expect(configContent).toContain('critical: 0');

      const hookFile = path.join(tempDir, '.git', 'hooks', 'pre-commit');
      expect(fs.existsSync(hookFile)).toBe(true);

      const hookContent = fs.readFileSync(hookFile, 'utf-8');
      expect(hookContent).toContain('apiguard scan --staged');
    });
  });

  describe('apiguard scan & gate', () => {
    it('should return exitCode 0 when scanning clean files', async () => {
      const cleanFile = path.join(tempDir, 'clean.ts');
      fs.writeFileSync(cleanFile, 'export function add(a: number, b: number): number { return a + b; }', 'utf-8');

      const cli = new ApiguardCli(tempDir);
      const exitCode = await cli.scan({
        files: ['clean.ts'],
      });

      expect(exitCode).toBe(0);
    });

    it('should return exitCode 1 and fail quality gate when a critical secret is found', async () => {
      const secretFile = path.join(tempDir, 'leaked.ts');
      const leakedKey = ['AK', 'IA9876543210FEDCBA'].join('');
      fs.writeFileSync(secretFile, `const secretKey = "${leakedKey}";`, 'utf-8');

      const cli = new ApiguardCli(tempDir);
      const exitCode = await cli.scan({
        files: ['leaked.ts'],
      });

      expect(exitCode).toBe(1);
    });

    it('should return exitCode 1 when a SAST SQL injection issue is found', async () => {
      const sqliFile = path.join(tempDir, 'query.ts');
      const queryStmt = ['const r = db.qu', 'ery(`SELECT * FROM products WHERE id = ${req.body.id}`);'].join('');
      fs.writeFileSync(sqliFile, queryStmt, 'utf-8');

      const cli = new ApiguardCli(tempDir);
      const exitCode = await cli.gate({
        files: ['query.ts'],
      });

      expect(exitCode).toBe(1);
    });
  });
});
