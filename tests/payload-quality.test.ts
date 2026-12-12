import { describe, expect, it } from 'vitest';
import {
  buildEmail,
  buildSms,
  buildUpi,
  buildVcard,
  escapeVcard,
  isValidUpiId,
  payloadBytes,
  QR_MAX_BYTES,
} from '../src/lib/payload';

describe('buildEmail encoding', () => {
  it('encodes spaces as %20, not +', () => {
    expect(buildEmail({ to: 'a@b.com', subject: 'hello world', body: 'a b' })).toBe(
      'mailto:a@b.com?subject=hello%20world&body=a%20b',
    );
  });
  it('encodes newlines and ampersands', () => {
    expect(buildEmail({ to: 'a@b.com', body: 'x&y\nz' })).toBe('mailto:a@b.com?body=x%26y%0Az');
  });
  it('keeps a literal plus as %2B', () => {
    expect(buildEmail({ to: 'a@b.com', subject: '1+1' })).toBe('mailto:a@b.com?subject=1%2B1');
  });
});

describe('vcard escaping', () => {
  it('escapes comma, semicolon, backslash and newline', () => {
    expect(escapeVcard('A, B; C\\D\nE')).toBe('A\\, B\\; C\\\\D\\nE');
  });
  it('applies escaping to fields', () => {
    const v = buildVcard({ firstName: 'Ada', org: 'Acme, Inc.; Ltd', address: '1 Main St, Pune' });
    expect(v).toContain('ORG:Acme\\, Inc.\\; Ltd');
    expect(v).toContain('ADR:;;1 Main St\\, Pune;;;;');
  });
});

describe('upi validation', () => {
  it('accepts valid VPAs', () => {
    expect(isValidUpiId('name@okhdfc')).toBe(true);
    expect(isValidUpiId('9876543210@paytm')).toBe(true);
    expect(isValidUpiId('first.last-1@ybl')).toBe(true);
  });
  it('rejects bad VPAs', () => {
    expect(isValidUpiId('')).toBe(false);
    expect(isValidUpiId('no-at-sign')).toBe(false);
    expect(isValidUpiId('a@')).toBe(false);
    expect(isValidUpiId('a b@bank')).toBe(false);
  });
  it('uses %20 for spaces in the note', () => {
    expect(buildUpi({ pa: 'me@bank', tn: 'rent may' })).toContain('tn=rent%20may');
  });
});

describe('capacity', () => {
  it('counts UTF-8 bytes', () => {
    expect(payloadBytes('abc')).toBe(3);
    expect(payloadBytes('€')).toBe(3);
  });
  it('exposes the QR byte limit by error level', () => {
    expect(QR_MAX_BYTES.L).toBe(2953);
    expect(QR_MAX_BYTES.H).toBe(1273);
  });
});

describe('sms', () => {
  it('keeps number only when body empty', () => {
    expect(buildSms({ to: ' +91 ', body: '  ' })).toBe('SMSTO:+91');
  });
});
