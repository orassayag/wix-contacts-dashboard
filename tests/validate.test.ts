import { describe, expect, it } from 'vitest';
import { hasIdentity, isValidEmail, isValidPhone, validateContactFields } from '../public/validate.js';

describe('phone rule', () => {
  it.each(['054-123-4567', '+44 (20) 7946 0958', '+1.555.123.4567', '0541234567', '(03) 555 0101'])('accepts %s', (phone) => {
    expect(isValidPhone(phone)).toBe(true);
  });

  it.each(['abc', '12345', '++44 20 7946', '1234567890123456', '054-123-4567 ext', ''])('rejects %s', (phone) => {
    expect(isValidPhone(phone)).toBe(false);
  });
});

describe('email rule', () => {
  it.each(['a@b.co', 'first.last+tag@example.co.il'])('accepts %s', (email) => {
    expect(isValidEmail(email)).toBe(true);
  });

  it.each(['plain', 'a@b', '@example.com', 'a b@example.com'])('rejects %s', (email) => {
    expect(isValidEmail(email)).toBe(false);
  });
});

describe('contact fields', () => {
  it('checks only the fields present', () => {
    expect(validateContactFields({ firstName: 'Only a name' })).toEqual({});
    expect(validateContactFields({ email: 'bad', phone: '1' })).toEqual({
      email: expect.any(String),
      phone: expect.any(String),
    });
  });

  it('treats an emptied field as a removal, not an error', () => {
    expect(validateContactFields({ email: '', phone: '' })).toEqual({});
  });

  it('needs a name, email or phone', () => {
    expect(hasIdentity({ firstName: '', lastName: '', email: '', phone: '' })).toBe(false);
    expect(hasIdentity({ phone: '054-123-4567' })).toBe(true);
  });
});
