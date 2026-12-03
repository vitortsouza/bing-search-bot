import { describe, it, expect } from 'vitest';
import { SEARCH_QUERIES } from './queries';

describe('SEARCH_QUERIES', () => {
  it('is not empty', () => {
    expect(SEARCH_QUERIES.length).toBeGreaterThan(0);
  });

  it('has no empty entries', () => {
    expect(SEARCH_QUERIES.every((q) => q.trim().length > 0)).toBe(true);
  });
});
