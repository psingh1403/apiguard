import * as fs from 'fs';
import * as path from 'path';
import { ApiguardConfig } from '../types/finding.types';

export const DEFAULT_CONFIG_FILENAME = '.apiguardrc.yaml';

export const DEFAULT_CONFIG: ApiguardConfig = {
  version: '1.0',
  quality_gate: {
    critical: 0,
    high: 0,
    medium: 10,
    low: -1,
    info: -1,
  },
  scanners: {
    typescript: { enabled: true },
    eslint: { enabled: true },
    prettier: { enabled: true },
    semgrep: { enabled: true },
    secrets: { enabled: true },
    dependencies: { enabled: true },
  },
  ignore_patterns: [
    '**/node_modules/**',
    '**/dist/**',
    '**/.turbo/**',
    '**/coverage/**',
    '**/*.min.js',
    '**/*.bundle.js',
    '**/pnpm-lock.yaml',
    '**/package-lock.json',
    '**/.env*',
    '**/tests/**',
    '**/test/**',
    '**/*.spec.ts',
    '**/*.test.ts',
    '**/scratch/**',
  ],
};

export function globToRegex(pattern: string): RegExp {
  let s = pattern.replace(/\\/g, '/').replace(/^\.\//, '');

  // Step 1: Replace glob wildcards with unique placeholders
  if (s.startsWith('**/')) {
    s = '__GLOB_STARSTAR_START__' + s.substring(3);
  }
  s = s.replace(/\/\*\*\//g, '__GLOB_STARSTAR_MID__');
  if (s.endsWith('/**')) {
    s = s.substring(0, s.length - 3) + '__GLOB_STARSTAR_END__';
  }
  s = s.replace(/\*\*/g, '__GLOB_STARSTAR__');
  s = s.replace(/\*/g, '__GLOB_STAR__');
  s = s.replace(/\?/g, '__GLOB_QUESTION__');

  // Step 2: Escape regex special characters
  s = s.replace(/[.+^${}()|[\]\\/]/g, '\\$&');

  // Step 3: Replace placeholders with regex constructs
  s = s.replace(/__GLOB_STARSTAR_START__/g, '(?:^|.*/)');
  s = s.replace(/__GLOB_STARSTAR_MID__/g, '/(?:.*/)?');
  s = s.replace(/__GLOB_STARSTAR_END__/g, '(?:/.*)?');
  s = s.replace(/__GLOB_STARSTAR__/g, '.*');
  s = s.replace(/__GLOB_STAR__/g, '[^/]*');
  s = s.replace(/__GLOB_QUESTION__/g, '[^/]');

  return new RegExp(`^${s}$`);
}

export function isFileIgnored(filePath: string, ignorePatterns: string[] = []): boolean {
  const normFile = filePath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (
    normFile.includes('node_modules') ||
    normFile.includes('.turbo') ||
    normFile.includes('dist/') ||
    normFile.startsWith('dist/') ||
    normFile === '.env' ||
    normFile.startsWith('.env.') ||
    normFile.includes('/.env')
  ) {
    return true;
  }

  return ignorePatterns.some((pattern) => {
    try {
      const regex = globToRegex(pattern);
      return regex.test(normFile);
    } catch {
      return false;
    }
  });
}

export function parseYamlOrJson(content: string): Record<string, any> {
  const trimmed = content.trim();
  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // Fall through to YAML parsing
    }
  }

  // Pure TypeScript lightweight YAML parser for standard config structures
  const result: Record<string, any> = {};
  const lines = content.split(/\r?\n/);
  const stack: { indent: number; obj: any; key?: string }[] = [
    { indent: -1, obj: result },
  ];

  for (let line of lines) {
    // Strip comments
    const commentIdx = line.indexOf('#');
    if (commentIdx >= 0) {
      // make sure # is not in quotes
      const beforeComment = line.substring(0, commentIdx);
      if (!beforeComment.includes('"') && !beforeComment.includes("'")) {
        line = beforeComment;
      }
    }

    if (!line.trim()) continue;

    const indent = line.search(/\S/);
    const lineText = line.trim();

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }

    if (lineText.startsWith('- ')) {
      // Array item
      const itemVal = lineText.substring(2).trim().replace(/^['"]|['"]$/g, '');
      const top = stack[stack.length - 1];

      if (top) {
        if (!Array.isArray(top.obj)) {
          // Convert placeholder {} to array [] if this was an array key
          if (stack.length >= 2 && top.key) {
            const grandParent = stack[stack.length - 2].obj;
            grandParent[top.key] = [];
            top.obj = grandParent[top.key];
          }
        }
        if (Array.isArray(top.obj)) {
          top.obj.push(parseValue(itemVal));
        }
      }
      continue;
    }

    const currentParent = stack[stack.length - 1].obj;

    const colonIdx = lineText.indexOf(':');
    if (colonIdx > 0) {
      const key = lineText.substring(0, colonIdx).trim();
      const rawVal = lineText.substring(colonIdx + 1).trim();

      if (rawVal === '') {
        // Nested object or start of array
        currentParent[key] = {};
        stack.push({ indent, obj: currentParent[key], key });
      } else if (rawVal === '[]') {
        currentParent[key] = [];
        stack.push({ indent, obj: currentParent[key], key });
      } else {
        currentParent[key] = parseValue(rawVal);
      }
    }
  }

  return result;
}

function parseValue(val: string): any {
  if (val === 'true') return true;
  if (val === 'false') return false;
  if (val === 'null') return null;
  if (!isNaN(Number(val)) && val !== '') return Number(val);
  return val.replace(/^['"]|['"]$/g, '');
}

export function serializeConfigToYaml(config: ApiguardConfig): string {
  return `# ============================================================
# APIGuard Static Analysis & Pre-Commit Quality Gate Config
# ============================================================
version: "${config.version}"

# Quality Gate Thresholds (max allowed findings before blocking commit)
# Set -1 for unlimited / unblocked
quality_gate:
  critical: ${config.quality_gate.critical}
  high: ${config.quality_gate.high}
  medium: ${config.quality_gate.medium}
  low: ${config.quality_gate.low ?? -1}
  info: ${config.quality_gate.info ?? -1}

# Static Analysis Scanners Configuration
scanners:
  typescript:
    enabled: ${config.scanners.typescript?.enabled ?? true}
  eslint:
    enabled: ${config.scanners.eslint?.enabled ?? true}
  prettier:
    enabled: ${config.scanners.prettier?.enabled ?? true}
  semgrep:
    enabled: ${config.scanners.semgrep?.enabled ?? true}
  secrets:
    enabled: ${config.scanners.secrets?.enabled ?? true}
  dependencies:
    enabled: ${config.scanners.dependencies?.enabled ?? true}

# Ignore Patterns (Glob)
ignore_patterns:
${(config.ignore_patterns || DEFAULT_CONFIG.ignore_patterns || [])
  .map((p) => `  - "${p}"`)
  .join('\n')}
`;
}

export function loadConfig(configPath?: string, cwd: string = process.cwd()): ApiguardConfig {
  const possiblePaths = configPath
    ? [path.resolve(cwd, configPath)]
    : [
        path.join(cwd, '.apiguardrc.yaml'),
        path.join(cwd, '.apiguardrc.yml'),
        path.join(cwd, '.apiguardrc.json'),
        path.join(cwd, '.apiguard.yaml'),
        path.join(cwd, '.apiguard.json'),
      ];

  for (const candidate of possiblePaths) {
    if (fs.existsSync(candidate)) {
      try {
        const content = fs.readFileSync(candidate, 'utf-8');
        const parsed = parseYamlOrJson(content);
        return mergeWithDefaults(parsed);
      } catch (err: any) {
        console.warn(`[APIGuard] Warning: Failed to parse config at ${candidate}: ${err.message}. Using default config.`);
      }
    }
  }

  return DEFAULT_CONFIG;
}

function mergeWithDefaults(partial: Record<string, any>): ApiguardConfig {
  return {
    version: partial.version || DEFAULT_CONFIG.version,
    quality_gate: {
      critical: partial.quality_gate?.critical ?? DEFAULT_CONFIG.quality_gate.critical,
      high: partial.quality_gate?.high ?? DEFAULT_CONFIG.quality_gate.high,
      medium: partial.quality_gate?.medium ?? DEFAULT_CONFIG.quality_gate.medium,
      low: partial.quality_gate?.low ?? DEFAULT_CONFIG.quality_gate.low,
      info: partial.quality_gate?.info ?? DEFAULT_CONFIG.quality_gate.info,
    },
    scanners: {
      typescript: { enabled: partial.scanners?.typescript?.enabled ?? true },
      eslint: { enabled: partial.scanners?.eslint?.enabled ?? true },
      prettier: { enabled: partial.scanners?.prettier?.enabled ?? true },
      semgrep: { enabled: partial.scanners?.semgrep?.enabled ?? true },
      secrets: { enabled: partial.scanners?.secrets?.enabled ?? true },
      dependencies: { enabled: partial.scanners?.dependencies?.enabled ?? true },
    },
    ignore_patterns: Array.isArray(partial.ignore_patterns)
      ? partial.ignore_patterns
      : DEFAULT_CONFIG.ignore_patterns,
    include_patterns: Array.isArray(partial.include_patterns) ? partial.include_patterns : undefined,
  };
}

export function writeDefaultConfig(targetDir: string = process.cwd()): string {
  const filePath = path.join(targetDir, DEFAULT_CONFIG_FILENAME);
  const yamlContent = serializeConfigToYaml(DEFAULT_CONFIG);
  fs.writeFileSync(filePath, yamlContent, 'utf-8');
  return filePath;
}
