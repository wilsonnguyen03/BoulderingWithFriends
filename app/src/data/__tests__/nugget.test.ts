import { isNewBest, nuggetFor } from '../nugget';
import { climb } from '../test-climb';

const v5 = { id: 'v5', label: 'V5', difficulty: 0.5 };

describe('isNewBest', () => {
  const easier = climb({ id: 'old' });

  it('is true only when harder than every earlier send at that gym', () => {
    const hard = climb({ id: 'new', grade: v5 });
    expect(isNewBest(hard, [easier, hard])).toBe(true);
    expect(isNewBest(climb({ id: 'new' }), [easier])).toBe(false);
  });

  it('ignores other gyms and climbs that have not gone', () => {
    const hard = climb({ id: 'new', grade: v5 });
    expect(isNewBest(hard, [climb({ id: 'x', gymId: 'other' })])).toBe(false);
    expect(isNewBest(hard, [climb({ id: 'y', result: 'project' })])).toBe(false);
    expect(isNewBest(climb({ grade: v5, result: 'project' }), [easier])).toBe(false);
  });
});

describe('nuggetFor', () => {
  it('counts sends of that grade at that gym in the same month', () => {
    const all = ['a', 'b', 'c'].map((id) => climb({ id }));
    const lastMonth = climb({ id: 'd', date: new Date(2026, 3, 1).getTime() });
    expect(nuggetFor(all[0], [...all, lastMonth], 'The Wall')).toBe('Third V3 at The Wall this month.');
  });

  it.each([
    [11, '11th'],
    [12, '12th'],
    [21, '21st'],
    [23, '23rd'],
  ])('writes %i as %s', (count, word) => {
    const all = Array.from({ length: count }, (_, i) => climb({ id: `${i}` }));
    expect(nuggetFor(all[0], all, 'The Wall')).toBe(`${word} V3 at The Wall this month.`);
  });
});
