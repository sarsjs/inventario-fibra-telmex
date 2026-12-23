import { describe, it, expect } from 'vitest';
import { ROLES } from './roles';

describe('ROLES', () => {
  it('defines the three supported roles', () => {
    expect(ROLES).toEqual(['administrator', 'warehouse_manager', 'installer']);
  });
});
