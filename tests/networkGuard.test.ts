import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkUrlAllowed, isPrivateNetworkUrl } from '../src/security/networkGuard.js';

describe('networkGuard', () => {
  it('identifies loopback, RFC1918, and cloud metadata addresses', () => {
    for (const url of [
      'http://localhost:3000/',
      'http://127.0.0.1:8080/admin',
      'http://[::1]:9222/json',
      'http://10.0.0.5/',
      'http://172.16.10.1/',
      'http://192.168.1.1/',
      'http://169.254.169.254/latest/meta-data/',
    ]) {
      assert.equal(isPrivateNetworkUrl(url), true, `Expected private: ${url}`);
    }
    assert.equal(isPrivateNetworkUrl('https://playwright.dev/'), false);
  });

  it('blocks private network even if allowedOrigins includes localhost', () => {
    const decision = checkUrlAllowed('http://localhost:8080/', {
      blockPrivateNetwork: true,
      allowedOrigins: ['http://localhost:*'],
    });
    assert.equal(decision.allowed, false);
  });

  it('enforces allowedOrigins for public hosts', () => {
    const ok = checkUrlAllowed('https://playwright.dev/docs', {
      blockPrivateNetwork: true,
      allowedOrigins: ['playwright.dev'],
    });
    assert.equal(ok.allowed, true);

    const denied = checkUrlAllowed('https://evil.example.com/', {
      blockPrivateNetwork: true,
      allowedOrigins: ['playwright.dev'],
    });
    assert.equal(denied.allowed, false);
  });
});
