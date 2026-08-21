import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  generateRequestId,
  generateTraceId,
  generateSpanId,
  generateApiKey,
  hashApiKey,
  createSuccessResponse,
  createErrorResponse,
} = require('../dist/index.js');

describe('Shared Utils', () => {
  it('should generate valid request ID with req_ prefix', () => {
    const reqId = generateRequestId();
    assert.ok(reqId.startsWith('req_'));
    assert.strictEqual(reqId.length, 20); // 'req_' + 16 hex chars
  });

  it('should generate 32-char hex trace ID', () => {
    const traceId = generateTraceId();
    assert.strictEqual(traceId.length, 32);
    assert.match(traceId, /^[0-9a-f]{32}$/);
  });

  it('should generate 16-char hex span ID', () => {
    const spanId = generateSpanId();
    assert.strictEqual(spanId.length, 16);
    assert.match(spanId, /^[0-9a-f]{16}$/);
  });

  it('should generate and hash API key correctly', () => {
    const keyData = generateApiKey('ag_live');
    assert.ok(keyData.rawKey.startsWith('ag_live_'));
    assert.strictEqual(hashApiKey(keyData.rawKey), keyData.keyHash);
    assert.ok(keyData.keyPrefix.startsWith('ag_live_'));
  });

  it('should format standard success response envelope', () => {
    const res = createSuccessResponse({ user: 'alice' }, 'req_123', 45);
    assert.strictEqual(res.success, true);
    assert.deepStrictEqual(res.data, { user: 'alice' });
    assert.strictEqual(res.meta.requestId, 'req_123');
    assert.strictEqual(res.meta.durationMs, 45);
    assert.ok(res.meta.timestamp);
  });

  it('should format standard error response envelope', () => {
    const res = createErrorResponse('RATE_LIMIT_EXCEEDED', 'Too many requests', 429, 'req_123');
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.error.code, 'RATE_LIMIT_EXCEEDED');
    assert.strictEqual(res.error.statusCode, 429);
    assert.strictEqual(res.error.requestId, 'req_123');
  });
});
