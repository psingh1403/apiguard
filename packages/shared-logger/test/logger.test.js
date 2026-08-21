import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { redactSensitiveData, createLogger } = require('../dist/index.js');

describe('Shared Logger', () => {
  it('should redact sensitive keys recursively', () => {
    const raw = {
      user: 'alice',
      password: 'secret_password_123',
      nested: {
        token: 'jwt.token.here',
        authorization: 'Bearer token',
        safeField: 'visible',
      },
    };

    const redacted = redactSensitiveData(raw);
    assert.deepStrictEqual(redacted, {
      user: 'alice',
      password: '[REDACTED]',
      nested: {
        token: '[REDACTED]',
        authorization: '[REDACTED]',
        safeField: 'visible',
      },
    });
  });

  it('should instantiate structured logger with child context', () => {
    const logger = createLogger('test-service', { env: 'test' });
    const child = logger.child({ requestId: 'req_123' });
    assert.ok(logger);
    assert.ok(child);
  });
});
