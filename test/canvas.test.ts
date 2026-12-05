import { describe, it, expect } from 'vitest';
import { heatColor } from '../src/ui/canvas';

describe('heatColor', () => {
  it('clamps heat to [0,1]', () => {
    expect(heatColor(-1)).toBe(heatColor(0));
    expect(heatColor(2)).toBe(heatColor(1));
  });
  it('returns rgba string', () => {
    expect(heatColor(0.5)).toMatch(/^rgba\(/);
  });
  it('hotter cells are brighter (higher green)', () => {
    const g = (s: string) => Number(s.match(/rgba\(\d+,(\d+),/)![1]);
    expect(g(heatColor(1))).toBeGreaterThan(g(heatColor(0)));
  });
});
