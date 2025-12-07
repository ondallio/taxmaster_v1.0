import { describe, it, expect } from 'vitest';

describe('Example Test Suite', () => {
  it('should pass a simple assertion', () => {
    expect(1 + 1).toBe(2);
  });

  it('should verify array contains item', () => {
    const arr = [1, 2, 3];
    expect(arr).toContain(2);
  });
});
