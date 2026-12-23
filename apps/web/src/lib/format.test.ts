import { describe, it, expect } from 'vitest';
import { formatSerial } from './format';

describe('formatSerial', () => {
  it('trims and uppercases the serial number', () => {
    expect(formatSerial('  abc-123 ')).toBe('ABC-123');
  });
});
