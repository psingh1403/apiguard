import {
  parseYamlOrJson,
  serializeConfigToYaml,
  loadConfig,
  DEFAULT_CONFIG,
} from '../../packages/cli/src/config/config';

describe('Configuration Manager', () => {
  it('should parse standard YAML configuration correctly', () => {
    const yaml = `
version: "1.0"
quality_gate:
  critical: 0
  high: 1
  medium: 5
scanners:
  typescript:
    enabled: true
  eslint:
    enabled: false
`;

    const parsed = parseYamlOrJson(yaml);
    expect(parsed.version).toBe('1.0');
    expect(parsed.quality_gate.critical).toBe(0);
    expect(parsed.quality_gate.high).toBe(1);
    expect(parsed.quality_gate.medium).toBe(5);
    expect(parsed.scanners.typescript.enabled).toBe(true);
    expect(parsed.scanners.eslint.enabled).toBe(false);
  });

  it('should parse JSON configuration correctly', () => {
    const json = JSON.stringify({
      version: '1.0',
      quality_gate: { critical: 0, high: 0, medium: 10 },
      scanners: { typescript: { enabled: true } },
    });

    const parsed = parseYamlOrJson(json);
    expect(parsed.version).toBe('1.0');
    expect(parsed.quality_gate.medium).toBe(10);
    expect(parsed.scanners.typescript.enabled).toBe(true);
  });

  it('should serialize ApiguardConfig to valid YAML', () => {
    const serialized = serializeConfigToYaml(DEFAULT_CONFIG);
    expect(serialized).toContain('version: "1.0"');
    expect(serialized).toContain('quality_gate:');
    expect(serialized).toContain('critical: 0');
    expect(serialized).toContain('scanners:');
  });

  it('should load default config when no config file is found', () => {
    const config = loadConfig('non-existent-file.yaml');
    expect(config.version).toBe('1.0');
    expect(config.quality_gate.critical).toBe(0);
    expect(config.quality_gate.high).toBe(0);
    expect(config.quality_gate.medium).toBe(10);
    expect(config.scanners.typescript?.enabled).toBe(true);
  });
});
