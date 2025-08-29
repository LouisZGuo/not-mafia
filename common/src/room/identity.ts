import { v4, validate } from 'uuid';

export function generateIdentity() {
  return v4();
}

export function isValidIdentity(identity: unknown): identity is string {
  return validate(identity);
}
