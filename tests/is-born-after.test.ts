import { describe, expect, it } from 'vitest';
import { isBornAfter } from '../src/index.js';

// Fabricated IDs only.
const id = '29901150101234';
describe('isBornAfter', () => {
  it('compares ISO dates strictly, including the equal-day boundary', () => {
    expect(isBornAfter(id, '1999-01-14')).toBe(true);
    expect(isBornAfter(id, '1999-01-15')).toBe(false);
    expect(isBornAfter(id, '1999-01-16')).toBe(false);
    expect(isBornAfter('30002290101234', '2000-02-28')).toBe(true);
  });

  it('uses the UTC calendar day for Date input without mutating it', () => {
    const date = new Date('1999-01-15T00:30:00+02:00');
    const timestamp = date.getTime();
    expect(isBornAfter(id, date)).toBe(true);
    expect(date.getTime()).toBe(timestamp);
    expect(isBornAfter(id, new Date('1999-01-15T23:59:59Z'))).toBe(false);
    expect(isBornAfter(id, new Date('1999-01-16T00:00:00Z'))).toBe(false);
    expect(isBornAfter(id, new Date('+010000-01-01T00:00:00Z'))).toBe(false);
  });

  it('returns false for invalid and future IDs', () => {
    for (const invalid of ['invalid', '', '29902300101234', '39901010101234', '29901159901234']) {
      expect(isBornAfter(invalid, '1900-01-01')).toBe(false);
    }
  });

  it('rejects invalid dates and unsupported inputs', () => {
    for (const invalid of ['1999-02-29', '2000-02-30', '1999-01-1', '01/14/1999',
      '1999-01-14T00:00:00Z', ' 1999-01-14 ', '', new Date(NaN), new Proxy(new Date(), {}), null, undefined, 0, {}]) {
      expect(isBornAfter(id, invalid)).toBe(false);
    }
  });
});
