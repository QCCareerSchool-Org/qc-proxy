import { isValidSecret } from '../src/secret.js';

describe('isValidSecret', () => {
  it('accepts a matching secret', () => {
    expect(isValidSecret('expected-secret', 'expected-secret')).toBe(true);
  });

  it('rejects a different secret', () => {
    expect(isValidSecret('expected-secret', 'wrong-secret')).toBe(false);
  });

  it('rejects a missing configured secret', () => {
    expect(isValidSecret(undefined, 'expected-secret')).toBe(false);
  });

  it('rejects a missing header secret', () => {
    expect(isValidSecret('expected-secret', undefined)).toBe(false);
  });
});
