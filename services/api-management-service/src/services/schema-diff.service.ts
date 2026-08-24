import { Injectable, BadRequestException } from '@nestjs/common';
import {
  ApiSchemaDiffResult,
  ApiSchemaDiffDetail,
  ApiEndpointSummary,
  HttpMethod,
} from '@apiguard/shared-types';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

@Injectable()
export class SchemaDiffService {
  private logger: StructuredLogger;

  constructor() {
    this.logger = createLogger('schema-diff-service');
  }

  /**
   * Compares two OpenAPI 3.0 specifications and identifies breaking vs. non-breaking changes.
   */
  compareOpenApiSchemas(sourceSpec: any, targetSpec: any): ApiSchemaDiffResult {
    if (!sourceSpec || typeof sourceSpec !== 'object') {
      throw new BadRequestException('Invalid source OpenAPI specification');
    }
    if (!targetSpec || typeof targetSpec !== 'object') {
      throw new BadRequestException('Invalid target OpenAPI specification');
    }

    const breakingChanges: string[] = [];
    const nonBreakingChanges: string[] = [];
    const details: ApiSchemaDiffDetail = {
      removedEndpoints: [],
      addedEndpoints: [],
      removedMethods: [],
      addedMethods: [],
      modifiedSchemas: [],
      breakingParameterChanges: [],
    };

    const sourcePaths = sourceSpec.paths || {};
    const targetPaths = targetSpec.paths || {};
    const httpMethods = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'];

    // 1. Check for removed or modified paths & methods
    for (const path of Object.keys(sourcePaths)) {
      if (!targetPaths[path]) {
        breakingChanges.push(`Endpoint removed: ${path}`);
        details.removedEndpoints.push(path);
        continue;
      }

      const sourcePathObj = sourcePaths[path];
      const targetPathObj = targetPaths[path];

      for (const method of httpMethods) {
        const sourceOp = sourcePathObj[method];
        const targetOp = targetPathObj[method];

        if (sourceOp && !targetOp) {
          const change = `HTTP Method removed: ${method.toUpperCase()} ${path}`;
          breakingChanges.push(change);
          details.removedMethods.push(`${method.toUpperCase()} ${path}`);
        } else if (sourceOp && targetOp) {
          // Compare operation parameters & request bodies
          this.compareOperationContracts(
            path,
            method.toUpperCase(),
            sourceOp,
            targetOp,
            breakingChanges,
            nonBreakingChanges,
            details
          );
        }
      }
    }

    // 2. Check for added paths & methods
    for (const path of Object.keys(targetPaths)) {
      if (!sourcePaths[path]) {
        nonBreakingChanges.push(`New endpoint introduced: ${path}`);
        details.addedEndpoints.push(path);
        continue;
      }

      const sourcePathObj = sourcePaths[path];
      const targetPathObj = targetPaths[path];

      for (const method of httpMethods) {
        const sourceOp = sourcePathObj[method];
        const targetOp = targetPathObj[method];

        if (!sourceOp && targetOp) {
          const change = `New HTTP Method added: ${method.toUpperCase()} ${path}`;
          nonBreakingChanges.push(change);
          details.addedMethods.push(`${method.toUpperCase()} ${path}`);
        }
      }
    }

    // 3. Compare component schemas if present
    this.compareComponentSchemas(
      sourceSpec.components?.schemas || {},
      targetSpec.components?.schemas || {},
      breakingChanges,
      nonBreakingChanges,
      details
    );

    const isCompatible = breakingChanges.length === 0;

    this.logger.info('Completed OpenAPI schema diff evaluation', {
      isCompatible,
      breakingCount: breakingChanges.length,
      nonBreakingCount: nonBreakingChanges.length,
    });

    return {
      isCompatible,
      breakingChangesCount: breakingChanges.length,
      nonBreakingChangesCount: nonBreakingChanges.length,
      breakingChanges,
      nonBreakingChanges,
      details,
      comparedAt: new Date().toISOString(),
    };
  }

  /**
   * Helper to extract standardized endpoint summaries from an OpenAPI document
   */
  extractEndpoints(spec: any): ApiEndpointSummary[] {
    if (!spec || !spec.paths) return [];

    const endpoints: ApiEndpointSummary[] = [];
    const httpMethods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];

    for (const [path, pathObj] of Object.entries(spec.paths)) {
      if (!pathObj || typeof pathObj !== 'object') continue;

      for (const method of httpMethods) {
        const op = (pathObj as any)[method.toLowerCase()];
        if (op) {
          endpoints.push({
            path,
            method,
            summary: op.summary,
            description: op.description,
            operationId: op.operationId,
            tags: op.tags || [],
            parametersCount: Array.isArray(op.parameters) ? op.parameters.length : 0,
            hasRequestBody: Boolean(op.requestBody),
            security: op.security ? Object.keys(op.security[0] || {}) : [],
          });
        }
      }
    }

    return endpoints;
  }

  private compareOperationContracts(
    path: string,
    method: string,
    sourceOp: any,
    targetOp: any,
    breaking: string[],
    nonBreaking: string[],
    details: ApiSchemaDiffDetail
  ): void {
    // Check parameters
    const sourceParams: any[] = sourceOp.parameters || [];
    const targetParams: any[] = targetOp.parameters || [];

    for (const tp of targetParams) {
      if (tp.required) {
        const sp = sourceParams.find((p) => p.name === tp.name && p.in === tp.in);
        if (!sp || !sp.required) {
          const msg = `New required ${tp.in} parameter added: '${tp.name}' on ${method} ${path}`;
          breaking.push(msg);
          details.breakingParameterChanges.push(msg);
        }
      }
    }

    for (const sp of sourceParams) {
      const tp = targetParams.find((p) => p.name === sp.name && p.in === sp.in);
      if (!tp && sp.required) {
        nonBreaking.push(`Previously required parameter '${sp.name}' removed on ${method} ${path}`);
      }
    }

    // Check request body requirement
    const sourceBodyReq = sourceOp.requestBody?.required === true;
    const targetBodyReq = targetOp.requestBody?.required === true;

    if (!sourceBodyReq && targetBodyReq) {
      const msg = `Request body changed from optional to REQUIRED on ${method} ${path}`;
      breaking.push(msg);
      details.breakingParameterChanges.push(msg);
    }
  }

  private compareComponentSchemas(
    sourceSchemas: Record<string, any>,
    targetSchemas: Record<string, any>,
    breaking: string[],
    nonBreaking: string[],
    details: ApiSchemaDiffDetail
  ): void {
    for (const [schemaName, sourceSchema] of Object.entries(sourceSchemas)) {
      const targetSchema = targetSchemas[schemaName];
      if (!targetSchema) {
        nonBreaking.push(`Schema definition '${schemaName}' removed from components`);
        continue;
      }

      const sourceProps = sourceSchema.properties || {};
      const targetProps = targetSchema.properties || {};
      const sourceReq: string[] = sourceSchema.required || [];
      const targetReq: string[] = targetSchema.required || [];

      // Check for removed properties
      for (const propName of Object.keys(sourceProps)) {
        if (!targetProps[propName]) {
          const msg = `Property '${propName}' removed in schema '${schemaName}'`;
          breaking.push(msg);
          details.modifiedSchemas.push(msg);
        }
      }

      // Check for newly required properties
      for (const reqProp of targetReq) {
        if (!sourceReq.includes(reqProp) && !sourceProps[reqProp]) {
          const msg = `New required property '${reqProp}' added in schema '${schemaName}'`;
          breaking.push(msg);
          details.modifiedSchemas.push(msg);
        }
      }

      // Check for newly added optional properties
      for (const propName of Object.keys(targetProps)) {
        if (!sourceProps[propName] && !targetReq.includes(propName)) {
          nonBreaking.push(`New optional property '${propName}' added in schema '${schemaName}'`);
        }
      }
    }
  }
}
