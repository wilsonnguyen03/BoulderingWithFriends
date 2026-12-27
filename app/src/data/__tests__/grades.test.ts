import { difficultyAt, MAX_STEPS, MIN_STEPS, presets } from '../grades';

describe('difficultyAt', () => {
  it('runs from 0 for the easiest step to 1 for the hardest', () => {
    expect(difficultyAt(0, 5)).toBe(0);
    expect(difficultyAt(2, 5)).toBe(0.5);
    expect(difficultyAt(4, 5)).toBe(1);
  });

  it('stays in range for a missing step or a single-step gym', () => {
    expect(difficultyAt(-1, 5)).toBe(0);
    expect(difficultyAt(9, 5)).toBe(1);
    expect(difficultyAt(0, 1)).toBe(0);
  });
});

it.each(Object.values(presets))('offers an allowed number of steps for $name', (preset) => {
  const { length } = preset.steps();
  expect(length).toBeGreaterThanOrEqual(MIN_STEPS);
  expect(length).toBeLessThanOrEqual(MAX_STEPS);
});
