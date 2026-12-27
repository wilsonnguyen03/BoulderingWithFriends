import { handleProblem, isOffensive, nameProblem, toHandle } from '../names';

describe('toHandle', () => {
  it('keeps lower case letters, numbers and underscores, without accents', () => {
    expect(toHandle('José O’Brien_7!')).toBe('joseobrien_7');
  });

  it('cuts off at 20 characters', () => {
    expect(toHandle('a'.repeat(30))).toHaveLength(20);
  });
});

describe('isOffensive', () => {
  it('catches swearing that is spaced out or number-swapped', () => {
    expect(isOffensive('sh1t')).toBe(true);
    expect(isOffensive('s h i t')).toBe(true);
  });

  it('leaves real names alone', () => {
    for (const name of ['Dickson', 'Nazir', 'Sam']) expect(isOffensive(name)).toBe(false);
  });
});

describe('name and username problems', () => {
  it('asks for a name', () => {
    expect(nameProblem('   ')).toBeDefined();
    expect(nameProblem('Sam')).toBeUndefined();
  });

  it('rejects short, reserved and taken usernames', () => {
    expect(handleProblem('ab', [])).toMatch(/at least 3/);
    expect(handleProblem('admin_1', [])).toMatch(/isn’t allowed/);
    expect(handleProblem('bouldr_team', [])).toMatch(/isn’t allowed/);
    expect(handleProblem('sam', ['sam'])).toMatch(/taken/);
    expect(handleProblem('sam', [undefined, 'alex'])).toBeUndefined();
  });
});
