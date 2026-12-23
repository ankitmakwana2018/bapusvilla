import { describe, expect, it } from 'vitest';
import { safeRedirectPath, signInPath } from './authRedirect';

describe('return to booking after sign-in', () => {
  it('keeps the guest\'s booking selection through sign-in', () => {
    const booking = '/booking?property=abc&room=r1&checkIn=2027-01-10&checkOut=2027-01-12&guests=3&rooms=1&meals=lunch';
    const redirect = new URL(signInPath(booking), 'https://example.com').searchParams.get('redirect');
    expect(safeRedirectPath(redirect)).toBe(booking);
  });

  it('refuses addresses outside the site', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/auth?redirect=/auth', '', null]) {
      expect(safeRedirectPath(bad)).toBe('/');
    }
  });
});
