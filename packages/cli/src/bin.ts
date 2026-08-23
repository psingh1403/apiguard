#!/usr/bin/env node

import { ApiguardCli } from './cli';

function printHelp() {
  console.log(`
APIGuard CLI - Static Analysis & Pre-Commit Quality Gate

USAGE:
  apiguard <command> [options]

COMMANDS:
  init            Initialize .apiguardrc.yaml and install the Git pre-commit hook
  scan            Run static analysis on source files and evaluate quality gate
  gate            Evaluate quality gate thresholds on staged/target files

OPTIONS:
  --staged        Analyze only staged files (used by git pre-commit hook)
  --format <fmt>  Output format: table (default), json, or unified
  --config <path> Path to custom .apiguardrc.yaml config file
  --force         Overwrite existing configuration during init
  --help, -h      Display this help message
  --version, -v   Display version information

EXAMPLES:
  apiguard init
  apiguard scan --staged
  apiguard scan --format json
  apiguard gate
`);
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === '--help' || command === '-h' || command === 'help') {
    printHelp();
    process.exit(0);
  }

  if (command === '--version' || command === '-v' || command === 'version') {
    console.log('apiguard v1.0.0');
    process.exit(0);
  }

  const cli = new ApiguardCli();
  const isStaged = args.includes('--staged');
  const isForce = args.includes('--force');
  const formatIdx = args.indexOf('--format');
  const format = (formatIdx >= 0 ? args[formatIdx + 1] : 'table') as any;
  const configIdx = args.indexOf('--config');
  const configPath = configIdx >= 0 ? args[configIdx + 1] : undefined;

  try {
    let exitCode = 0;

    switch (command) {
      case 'init':
        exitCode = await cli.init({ force: isForce });
        break;

      case 'scan':
        exitCode = await cli.scan({
          staged: isStaged,
          format,
          configPath,
        });
        break;

      case 'gate':
        exitCode = await cli.gate({
          staged: isStaged,
          format,
          configPath,
        });
        break;

      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        exitCode = 1;
        break;
    }

    process.exit(exitCode);
  } catch (err: any) {
    console.error(`❌ [APIGuard CLI Error] ${err.message}`);
    process.exit(1);
  }
}

main();
