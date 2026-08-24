import { DynamicRouteRegistry } from '../src/proxy/dynamic-route.registry';

describe('DynamicRouteRegistry Tests', () => {
  let registry: DynamicRouteRegistry;

  beforeEach(async () => {
    registry = new DynamicRouteRegistry();
    // Populate with baseline routes
    await registry.reloadRoutes();
  });

  afterEach(async () => {
    await registry.onModuleDestroy().catch(() => {});
  });

  it('1. should match exact path and resolve correct upstream URL', () => {
    const match = registry.match('GET', '/api/v1/products');
    expect(match).not.toBeNull();
    expect(match?.serviceName.toLowerCase()).toContain('product');
    expect(match?.targetUrl).toContain('/api/v1/products');
  });

  it('2. should match sub-paths under a prefix route', () => {
    const match = registry.match('GET', '/api/v1/products/12345/details');
    expect(match).not.toBeNull();
    expect(match?.serviceName.toLowerCase()).toContain('product');
    expect(match?.targetUrl).toContain('/api/v1/products/12345/details');
  });

  it('3. should support method matching for ALL methods', () => {
    const getMatch = registry.match('GET', '/api/v1/auth/login');
    const postMatch = registry.match('POST', '/api/v1/auth/login');
    expect(getMatch).not.toBeNull();
    expect(postMatch).not.toBeNull();
    expect(getMatch?.serviceName.toLowerCase()).toContain('user');
  });

  it('4. should return null for completely unmapped routes', () => {
    const match = registry.match('GET', '/unknown/random/endpoint');
    expect(match).toBeNull();
  });
});
