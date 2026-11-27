export const IDENTITY_MESSAGE = 'Keep a name, email or phone';
export const EMAIL_MESSAGE = 'Enter a valid email, like name@example.com';
export const PHONE_MESSAGE = 'Enter a phone with 7 to 15 digits, like 054-123-4567';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARACTERS = /^\+?[0-9(][0-9\s\-.()]*$/;
const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;

/** @param {string} email */
export function isValidEmail(email) {
  return EMAIL_PATTERN.test(email);
}

/** @param {string} phone */
export function isValidPhone(phone) {
  if (!PHONE_CHARACTERS.test(phone)) {
    return false;
  }
  const digitCount = phone.replace(/[^0-9]/g, '').length;
  return digitCount >= MIN_PHONE_DIGITS && digitCount <= MAX_PHONE_DIGITS;
}

/**
 * Checks only the fields present, so an old value the user didn't touch is never re-checked.
 * @param {{ firstName?: string, lastName?: string, email?: string, phone?: string }} fields
 * @returns {{ email?: string, phone?: string }}
 */
export function validateContactFields(fields) {
  /** @type {{ email?: string, phone?: string }} */
  const fieldErrors = {};
  if (fields.email && !isValidEmail(fields.email)) {
    fieldErrors.email = EMAIL_MESSAGE;
  }
  if (fields.phone && !isValidPhone(fields.phone)) {
    fieldErrors.phone = PHONE_MESSAGE;
  }
  return fieldErrors;
}

/** @param {{ firstName?: string, lastName?: string, email?: string, phone?: string }} fields */
export function hasIdentity(fields) {
  return Boolean(fields.firstName || fields.lastName || fields.email || fields.phone);
}
