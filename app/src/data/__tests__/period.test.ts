import { periodRange, timeAgo } from '../period';

// Wednesday 6 January 2027, so that going back crosses into the year before.
const now = new Date(2027, 0, 6, 15, 30);

describe('periodRange', () => {
  it('covers one day, ending where the next begins', () => {
    expect(periodRange('day', 0, now)).toEqual({
      start: new Date(2027, 0, 6),
      end: new Date(2027, 0, 7),
      title: 'Today',
    });
    expect(periodRange('day', 1, now).title).toBe('Yesterday');
    expect(periodRange('day', 6, now).title).toBe('Thu 31 Dec');
  });

  it('starts weeks on Monday', () => {
    expect(periodRange('week', 0, now)).toEqual({
      start: new Date(2027, 0, 4),
      end: new Date(2027, 0, 11),
      title: 'This week',
    });
    // Sunday belongs to the week that began six days earlier.
    expect(periodRange('week', 0, new Date(2027, 0, 10)).start).toEqual(new Date(2027, 0, 4));
    expect(periodRange('week', 2, now).title).toBe('21 Dec to 27 Dec');
  });

  it('names the year of a month only when it is not this one', () => {
    expect(periodRange('month', 0, now).title).toBe('January');
    expect(periodRange('month', 1, now)).toEqual({
      start: new Date(2026, 11, 1),
      end: new Date(2027, 0, 1),
      title: 'December 2026',
    });
  });
});

describe('timeAgo', () => {
  const at = now.getTime();
  const minute = 60_000;

  it.each([
    [0, 'Just now'],
    [59 * minute, '59 min ago'],
    [60 * minute, '1 hour ago'],
    [23 * 60 * minute, '23 hours ago'],
    [24 * 60 * minute, '1 day ago'],
    [6 * 24 * 60 * minute, '6 days ago'],
    [7 * 24 * 60 * minute, '30 Dec'],
  ])('describes %i ms ago as "%s"', (ago, text) => {
    expect(timeAgo(at - ago, at)).toBe(text);
  });
});
