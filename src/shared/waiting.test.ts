import { describe, expect, it } from 'vitest';
import { arrived, currentWait, during, nearlyThere, startArriving, startWait, waitTitle } from './waiting';

describe('waiting', () => {
  it('keeps the first name until everything has finished', () => {
    const scan = startWait('Reading your receipt');
    const save = startWait('Adding to your expenses');
    expect(currentWait().title).toBe('Reading your receipt');
    scan();
    expect(currentWait().title).toBe('Adding to your expenses');
    save();
    save(); // ending twice does nothing
    expect(currentWait().title).toBeNull();
  });

  it('ends when the work fails', async () => {
    await expect(during('Saving', () => Promise.reject(new Error('no')))).rejects.toThrow('no');
    expect(currentWait().title).toBeNull();
  });
});

describe('signing in', () => {
  it('is one screen from start to finish, whatever is asked for on the way', async () => {
    startArriving('Signing you in', true);
    startArriving('Signing you in'); // the request itself joins the screen that is already up
    expect(currentWait()).toMatchObject({ title: 'Signing you in', atOnce: true });
    await during('Saving', async () => expect(currentWait().title).toBe('Signing you in'));
    nearlyThere();
    expect(currentWait().title).toBe('Signing you in');
    arrived();
    arrived();
    expect(currentWait()).toMatchObject({ title: null, atOnce: false });
  });
});

describe('waitTitle', () => {
  it('names what is happening', () => {
    expect(waitTitle('post', '/auth/login')).toBe('Signing you in');
    expect(waitTitle('post', '/auth/logout')).toBe('Signing you out');
    expect(waitTitle('post', 'messages/4/report')).toBe('Sending your report');
    expect(waitTitle('put', 'goals/3')).toBe('Saving');
    expect(waitTitle('delete', 'goals/3')).toBe('Removing it');
  });

  it('stays out of the way of background work and instant taps', () => {
    for (const url of ['/auth/refresh', 'messages/with/maya/read', 'assets/crypto/refresh', 'bank/sync', 'deals/4/vote', 'deals/4/save', 'profile/privacy', 'chat', 'messages']) {
      expect(waitTitle('post', url)).toBeNull();
    }
  });
});
