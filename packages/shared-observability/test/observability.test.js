import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parseTraceParent, createTraceParent } = require('../dist/index.js');

describe('Shared Observability', () => {
  it('should create and parse W3C traceparent correctly', () => {
    const traceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const spanId = '00f067aa0ba902b7';
    const traceParent = createTraceParent(traceId, spanId, true);

    assert.strictEqual(traceParent, `00-${traceId}-${spanId}-01`);

    const parsed = parseTraceParent(traceParent);
    assert.ok(parsed);
    assert.strictEqual(parsed.traceId, traceId);
    assert.strictEqual(parsed.spanId, spanId);
    assert.strictEqual(parsed.traceFlags, '01');
  });

  it('should return null for invalid traceparent', () => {
    assert.strictEqual(parseTraceParent(''), null);
    assert.strictEqual(parseTraceParent('invalid-format'), null);
  });
});
