import { IDENTITY_MESSAGE } from '../public/validate.js';
import { isNoResponseError, readWixError } from './wixErrorShape.js';

export type UserFacingError = {
  status: number;
  message: string;
  action?: 'reload';
};

export const MESSAGES = {
  unreachable: "Couldn't reach Wix — try again",
  staleRevision: 'This contact changed since you opened it — reload it and save again',
  duplicateEmail: 'A contact with this email already exists',
  duplicatePhone: 'Another contact already has this phone',
  duplicateContact: 'A contact with this email or phone already exists',
  notFound: 'This contact no longer exists — reload the list',
  credentials: "Wix refused the API key or site ID — check the key's Contacts permission and the site ID",
  memberEmail: 'This contact is a site member — change their email in Members',
  memberDelete: 'This contact is a site member — delete them in Members',
  unexpected: 'Something went wrong in the dashboard server',
} as const;

export const STALE_REVISION_CODES = new Set(['INVALID_REVISION']);
const MEMBER_DELETE_CODES = new Set(['UNAUTHORIZED_DELETE_MEMBER', 'CANNOT_DELETE_MEMBER', 'CANNOT_DELETE_WIX_USERS_MEMBER']);
const REASON_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,63}$/;

function duplicateMessage(matchType: string | undefined): string {
  if (matchType === 'EMAIL') {
    return MESSAGES.duplicateEmail;
  }
  if (matchType === 'PHONE') {
    return MESSAGES.duplicatePhone;
  }
  return MESSAGES.duplicateContact;
}

export function toUserFacingError(error: unknown): UserFacingError {
  if (isNoResponseError(error)) {
    return { status: 502, message: MESSAGES.unreachable };
  }
  const { hasResponse, status, code, matchType } = readWixError(error);
  if (!hasResponse) {
    return { status: 500, message: MESSAGES.unexpected };
  }
  if (code && STALE_REVISION_CODES.has(code)) {
    return { status: 409, message: MESSAGES.staleRevision, action: 'reload' };
  }
  if (code && MEMBER_DELETE_CODES.has(code)) {
    return { status: 400, message: MESSAGES.memberDelete };
  }
  switch (code) {
    case 'DUPLICATE_EMAIL':
      return { status: 409, message: MESSAGES.duplicateEmail };
    case 'DUPLICATE_PHONE':
      return { status: 409, message: MESSAGES.duplicatePhone };
    case 'DUPLICATE_CONTACT_EXISTS':
      return { status: 409, message: duplicateMessage(matchType) };
    case 'INSUFFICIENT_CONTACT_DATA':
      return { status: 400, message: IDENTITY_MESSAGE };
    case 'CANNOT_UPDATE_MEMBER_EMAIL':
      return { status: 400, message: MESSAGES.memberEmail };
  }
  if (status === 404) {
    return { status: 404, message: MESSAGES.notFound };
  }
  if (status === 401 || status === 403) {
    return { status: 502, message: MESSAGES.credentials };
  }
  const shownCode = code && REASON_CODE_PATTERN.test(code) ? ` (${code})` : '';
  return { status: 502, message: `Wix refused the request${shownCode}` };
}
