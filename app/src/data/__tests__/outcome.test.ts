import { withAttempts, withResult } from '../outcome';

describe('withResult', () => {
  it('makes a flash exactly one try', () => {
    expect(withResult({ result: 'sent', attempts: 6 }, 'flash')).toEqual({ result: 'flash', attempts: 1 });
  });

  it('needs at least two tries for a send', () => {
    expect(withResult({ result: 'flash', attempts: 1 }, 'sent')).toEqual({ result: 'sent', attempts: 2 });
    expect(withResult({ result: 'project', attempts: 5 }, 'sent')).toEqual({ result: 'sent', attempts: 5 });
  });

  it('keeps the tries of a climb that has not gone yet', () => {
    expect(withResult({ result: 'sent', attempts: 4 }, 'project')).toEqual({ result: 'project', attempts: 4 });
  });
});

describe('withAttempts', () => {
  it('switches between flash and sent with the number of tries', () => {
    expect(withAttempts({ result: 'sent', attempts: 3 }, 1)).toEqual({ result: 'flash', attempts: 1 });
    expect(withAttempts({ result: 'flash', attempts: 1 }, 2)).toEqual({ result: 'sent', attempts: 2 });
  });

  it('never turns a project into a send', () => {
    expect(withAttempts({ result: 'project', attempts: 3 }, 1)).toEqual({ result: 'project', attempts: 1 });
  });

  it('keeps tries between the least allowed and 999', () => {
    expect(withAttempts({ result: 'sent', attempts: 2 }, 0).attempts).toBe(1);
    expect(withAttempts({ result: 'sent', attempts: 2 }, 1, 2)).toEqual({ result: 'sent', attempts: 2 });
    expect(withAttempts({ result: 'sent', attempts: 2 }, 5000).attempts).toBe(999);
  });
});
