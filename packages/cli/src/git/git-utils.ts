import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export function isGitRepo(cwd: string = process.cwd()): boolean {
  if (fs.existsSync(path.join(cwd, '.git'))) {
    return true;
  }
  try {
    execSync('git rev-parse --is-inside-work-tree', {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      encoding: 'utf-8',
    });
    return true;
  } catch {
    return false;
  }
}

export function getGitRepoRoot(cwd: string = process.cwd()): string {
  try {
    const output = execSync('git rev-parse --show-toplevel', {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      encoding: 'utf-8',
    });
    return output.trim();
  } catch {
    return cwd;
  }
}

export function getStagedFiles(cwd: string = process.cwd()): string[] {
  try {
    const output = execSync('git diff --cached --name-only --diff-filter=ACMR', {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      encoding: 'utf-8',
    });

    return output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((file) => file.replace(/\\/g, '/'));
  } catch (err) {
    return [];
  }
}

export function getChangedFiles(cwd: string = process.cwd()): string[] {
  try {
    const output = execSync('git diff --name-only --diff-filter=ACMR', {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      encoding: 'utf-8',
    });

    return output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((file) => file.replace(/\\/g, '/'));
  } catch {
    return [];
  }
}

export function installPreCommitHook(rootDir: string = process.cwd()): {
  success: boolean;
  hookPath: string;
  message: string;
} {
  const gitDir = path.join(rootDir, '.git');
  if (!fs.existsSync(gitDir)) {
    return {
      success: false,
      hookPath: '',
      message: 'Not a git repository (missing .git directory). Please initialize git first.',
    };
  }

  const hooksDir = path.join(gitDir, 'hooks');
  if (!fs.existsSync(hooksDir)) {
    fs.mkdirSync(hooksDir, { recursive: true });
  }

  const hookPath = path.join(hooksDir, 'pre-commit');

  const hookContent = `#!/usr/bin/env sh
# ============================================================
# APIGuard Automated Pre-Commit Static Analysis & Quality Gate
# ============================================================

echo "🛡️  APIGuard: Running pre-commit static analysis on staged files..."

# Check if apiguard CLI is available globally, via pnpm/npx, or local node dist
if command -v apiguard >/dev/null 2>&1; then
  apiguard scan --staged
elif [ -f "./packages/cli/dist/bin.js" ]; then
  node ./packages/cli/dist/bin.js scan --staged
elif command -v pnpm >/dev/null 2>&1; then
  pnpm apiguard scan --staged
elif command -v npx >/dev/null 2>&1; then
  npx apiguard scan --staged
else
  echo "⚠️  [APIGuard] Warning: apiguard CLI not found. Skipping static analysis."
  exit 0
fi

EXIT_CODE=$?

if [ $EXIT_CODE -ne 0 ]; then
  echo ""
  echo "❌ [APIGuard] Quality gate violated. Commit blocked."
  echo "👉 Fix the static analysis / security issues above and try committing again."
  exit 1
fi

exit 0
`;

  try {
    fs.writeFileSync(hookPath, hookContent, { encoding: 'utf-8', mode: 0o755 });
    
    // Also support Husky if .husky directory exists
    const huskyDir = path.join(rootDir, '.husky');
    if (fs.existsSync(huskyDir)) {
      const huskyHook = path.join(huskyDir, 'pre-commit');
      fs.writeFileSync(huskyHook, `pnpm apiguard scan --staged\n`, { encoding: 'utf-8', mode: 0o755 });
    }

    return {
      success: true,
      hookPath,
      message: `Pre-commit hook successfully installed at ${hookPath}`,
    };
  } catch (err: any) {
    return {
      success: false,
      hookPath,
      message: `Failed to write pre-commit hook: ${err.message}`,
    };
  }
}
