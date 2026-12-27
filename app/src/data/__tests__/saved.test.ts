import { changedRows, fromRows } from '../saved';
import { climb } from '../test-climb';

describe('fromRows', () => {
  it('returns climbs newest first', () => {
    const rows = new Map([
      ['climb/old', JSON.stringify(climb({ id: 'old', date: 1 }))],
      ['climb/new', JSON.stringify(climb({ id: 'new', date: 2 }))],
    ]);
    expect(fromRows(rows).climbs.map((c) => c.id)).toEqual(['new', 'old']);
  });

  it('skips damaged rows and keeps the rest', () => {
    const rows = new Map([
      ['climb/good', JSON.stringify(climb({ id: 'good' }))],
      ['climb/broken', '{not json'],
      ['climb/empty', 'null'],
      ['climb/wrong', JSON.stringify(climb({ id: 'somethingElse' }))],
      ['profile', '{}'],
      ['gyms', '[]'],
    ]);
    const saved = fromRows(rows);
    expect(saved.climbs.map((c) => c.id)).toEqual(['good']);
    expect(saved.profile).toBeUndefined();
    expect(saved.gyms).toBeUndefined();
  });
});

describe('changedRows', () => {
  const kept = climb({ id: 'kept' });
  const edited = climb({ id: 'edited' });
  const removed = climb({ id: 'removed' });

  it('writes only what changed and removes what is gone', () => {
    const after = { ...edited, attempts: 7 };
    const added = climb({ id: 'added' });
    const changes = changedRows(
      { climbs: [kept, edited, removed] },
      { climbs: [kept, after, added] },
    );
    expect(changes).toEqual(
      new Map([
        ['climb/edited', JSON.stringify(after)],
        ['climb/added', JSON.stringify(added)],
        ['climb/removed', null],
      ]),
    );
  });

  it('writes nothing when nothing changed', () => {
    expect(changedRows({ climbs: [kept] }, { climbs: [kept] }).size).toBe(0);
  });
});
