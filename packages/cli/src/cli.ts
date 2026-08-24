import * as path from 'path';
import * as fs from 'fs';
import {
  ScannerStatusResult,
  ScanOptions,
  UnifiedFinding,
} from './types/finding.types';
import {
  loadConfig,
  writeDefaultConfig,
  DEFAULT_CONFIG_FILENAME,
  isFileIgnored,
} from './config/config';
import {
  getGitRepoRoot,
  getStagedFiles,
  installPreCommitHook,
  isGitRepo,
} from './git/git-utils';
import { Scanner } from './scanners/base-scanner';
import { TypeScriptScanner } from './scanners/typescript-scanner';
import { ESLintScanner } from './scanners/eslint-scanner';
import { PrettierScanner } from './scanners/prettier-scanner';
import { SemgrepScanner } from './scanners/semgrep-scanner';
import { GitleaksScanner } from './scanners/gitleaks-scanner';
import { DependencyScanner } from './scanners/dependency-scanner';
import { evaluateQualityGate } from './gate/quality-gate';
import { CliReporter } from './reporter/cli-reporter';

export class ApiguardCli {
  private rootDir: string;

  constructor(rootDir?: string) {
    this.rootDir = rootDir || getGitRepoRoot(process.cwd());
  }

  public async init(options: { force?: boolean } = {}): Promise<number> {
    console.log('🛡️  APIGuard: Initializing static analysis and quality gate configuration...');

    // 1. Write .apiguardrc.yaml if not present
    const configPath = path.join(this.rootDir, DEFAULT_CONFIG_FILENAME);
    if (!fs.existsSync(configPath) || options.force) {
      writeDefaultConfig(this.rootDir);
      console.log(`✓ Created configuration file: ${DEFAULT_CONFIG_FILENAME}`);
    } else {
      console.log(`ℹ Configuration file already exists: ${DEFAULT_CONFIG_FILENAME}`);
    }

    // 2. Install Git pre-commit hook
    if (isGitRepo(this.rootDir)) {
      const hookRes = installPreCommitHook(this.rootDir);
      if (hookRes.success) {
        console.log(`✓ Installed Git pre-commit hook at: ${hookRes.hookPath}`);
      } else {
        console.warn(`⚠️  ${hookRes.message}`);
      }
    } else {
      console.warn('⚠️  Current directory is not a Git repository. Pre-commit hook was not installed.');
    }

    console.log('');
    console.log('🎉 APIGuard initialization complete!');
    console.log('Run `apiguard scan --staged` to test static analysis.');
    return 0;
  }

  public async scan(options: ScanOptions = {}): Promise<number> {
    const config = loadConfig(options.configPath, this.rootDir);
    const stagedOnly = options.staged ?? false;

    // Resolve target files
    let targetFiles: string[] = [];
    if (options.files && options.files.length > 0) {
      targetFiles = options.files;
    } else if (stagedOnly) {
      targetFiles = getStagedFiles(this.rootDir);
      if (targetFiles.length === 0) {
        console.log('ℹ No staged files detected for commit. Skipping static analysis.');
        return 0;
      }
    } else {
      targetFiles = this.collectAllFiles(this.rootDir);
    }

    // Filter out ignore patterns
    const ignoreList = Array.isArray(config.ignore_patterns) ? config.ignore_patterns : [];
    targetFiles = targetFiles.filter((file) => !isFileIgnored(file, ignoreList));

    // Instantiate scanners based on config
    const scanners: Scanner[] = [];

    if (config.scanners.typescript?.enabled !== false) {
      scanners.push(new TypeScriptScanner());
    }
    if (config.scanners.eslint?.enabled !== false) {
      scanners.push(new ESLintScanner());
    }
    if (config.scanners.prettier?.enabled !== false) {
      scanners.push(new PrettierScanner());
    }
    if (config.scanners.semgrep?.enabled !== false) {
      scanners.push(new SemgrepScanner());
    }
    if (config.scanners.secrets?.enabled !== false) {
      scanners.push(new GitleaksScanner());
    }
    if (config.scanners.dependencies?.enabled !== false) {
      scanners.push(new DependencyScanner());
    }

    // Execute scanners in parallel
    const scannerContext = {
      rootDir: this.rootDir,
      stagedOnly,
      targetFiles,
      verbose: options.verbose,
    };

    const scannerResults: ScannerStatusResult[] = await Promise.all(
      scanners.map((s) => s.run(scannerContext))
    );

    // Aggregate findings
    const allFindings: UnifiedFinding[] = [];
    for (const res of scannerResults) {
      allFindings.push(...res.findings);
    }

    // Evaluate Quality Gate
    const gateResult = evaluateQualityGate(allFindings, config);

    // Render output
    if (options.format === 'json' || options.format === 'unified') {
      CliReporter.printJson(scannerResults, gateResult, allFindings);
    } else {
      CliReporter.printSummary(scannerResults, gateResult);
      if (!gateResult.passed) {
        CliReporter.printDetailedFindings(allFindings);
      }
    }

    return gateResult.passed ? 0 : 1;
  }

  public async gate(options: ScanOptions = {}): Promise<number> {
    // Convenience command: runs scan and strictly returns quality gate exit code
    return this.scan(options);
  }

  private collectAllFiles(rootDir: string): string[] {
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
