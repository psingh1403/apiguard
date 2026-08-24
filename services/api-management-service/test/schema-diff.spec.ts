import { SchemaDiffService } from '../src/services/schema-diff.service';

describe('SchemaDiffService — Unit Tests', () => {
  let diffService: SchemaDiffService;

  beforeEach(() => {
    diffService = new SchemaDiffService();
  });

  const baseSpec = {
    openapi: '3.0.0',
    info: { title: 'Test API', version: '1.0.0' },
    paths: {
      '/api/v1/users': {
        get: {
          summary: 'Get all users',
          parameters: [{ name: 'limit', in: 'query', required: false }],
          responses: { '200': { description: 'Success' } },
        },
        post: {
          summary: 'Create user',
          requestBody: {
            required: false,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateUserDto' } } },
          },
          responses: { '201': { description: 'Created' } },
        },
      },
    },
    components: {
      schemas: {
        CreateUserDto: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            name: { type: 'string' },
          },
          required: ['email'],
        },
      },
    },
  };

  it('should report fully compatible when schemas are identical', () => {
    const result = diffService.compareOpenApiSchemas(baseSpec, baseSpec);
    expect(result.isCompatible).toBe(true);
    expect(result.breakingChangesCount).toBe(0);
    expect(result.nonBreakingChangesCount).toBe(0);
  });

  it('should detect removed endpoint as a breaking change', () => {
    const modified = {
      ...baseSpec,
      paths: {},
    };

    const result = diffService.compareOpenApiSchemas(baseSpec, modified);
    expect(result.isCompatible).toBe(false);
    expect(result.breakingChangesCount).toBeGreaterThan(0);
    expect(result.breakingChanges).toContain('Endpoint removed: /api/v1/users');
    expect(result.details.removedEndpoints).toContain('/api/v1/users');
  });

  it('should detect removed HTTP method as a breaking change', () => {
    const modified = {
      ...baseSpec,
      paths: {
        '/api/v1/users': {
          get: baseSpec.paths['/api/v1/users'].get,
        },
      },
    };

    const result = diffService.compareOpenApiSchemas(baseSpec, modified);
    expect(result.isCompatible).toBe(false);
    expect(result.breakingChanges).toContain('HTTP Method removed: POST /api/v1/users');
  });

  it('should detect newly introduced endpoint as non-breaking safe addition', () => {
    const modified = {
      ...baseSpec,
      paths: {
        ...baseSpec.paths,
        '/api/v1/users/search': {
          get: {
            summary: 'Search users',
            responses: { '200': { description: 'Results' } },
          },
        },
      },
    };

    const result = diffService.compareOpenApiSchemas(baseSpec, modified);
    expect(result.isCompatible).toBe(true);
    expect(result.nonBreakingChangesCount).toBe(1);
    expect(result.nonBreakingChanges).toContain('New endpoint introduced: /api/v1/users/search');
    expect(result.details.addedEndpoints).toContain('/api/v1/users/search');
  });

  it('should detect new required parameter as breaking change', () => {
    const modified = {
      ...baseSpec,
      paths: {
        '/api/v1/users': {
          ...baseSpec.paths['/api/v1/users'],
          get: {
            summary: 'Get all users',
            parameters: [
              { name: 'limit', in: 'query', required: false },
              { name: 'apiKey', in: 'header', required: true },
            ],
            responses: { '200': { description: 'Success' } },
          },
        },
      },
    };

    const result = diffService.compareOpenApiSchemas(baseSpec, modified);
    expect(result.isCompatible).toBe(false);
    expect(result.breakingChanges.some((c) => c.includes("New required header parameter added: 'apiKey'"))).toBe(true);
  });

  it('should detect request body changing from optional to required as breaking change', () => {
    const modified = {
      ...baseSpec,
      paths: {
        '/api/v1/users': {
          ...baseSpec.paths['/api/v1/users'],
          post: {
            summary: 'Create user',
            requestBody: {
              required: true,
              content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateUserDto' } } },
            },
            responses: { '201': { description: 'Created' } },
          },
        },
      },
    };

    const result = diffService.compareOpenApiSchemas(baseSpec, modified);
    expect(result.isCompatible).toBe(false);
    expect(result.breakingChanges).toContain('Request body changed from optional to REQUIRED on POST /api/v1/users');
  });

  it('should detect removed schema property as breaking change', () => {
    const modified = {
      ...baseSpec,
      components: {
        schemas: {
          CreateUserDto: {
            type: 'object',
            properties: {
              email: { type: 'string' },
            },
            required: ['email'],
          },
        },
      },
    };

    const result = diffService.compareOpenApiSchemas(baseSpec, modified);
    expect(result.isCompatible).toBe(false);
    expect(result.breakingChanges).toContain("Property 'name' removed in schema 'CreateUserDto'");
  });

  it('should accurately extract standardized endpoints from OpenAPI spec', () => {
    const endpoints = diffService.extractEndpoints(baseSpec);
    expect(endpoints).toHaveLength(2);
    expect(endpoints[0].path).toBe('/api/v1/users');
    expect(endpoints[0].method).toBe('GET');
    expect(endpoints[0].summary).toBe('Get all users');
    expect(endpoints[1].method).toBe('POST');
  });
});
