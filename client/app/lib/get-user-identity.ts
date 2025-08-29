import { generateIdentity } from '@not-mafia/common/room';

export function getUserIdentity() {
  const storedIdentity = localStorage.getItem('identity');

  if (storedIdentity) {
    return storedIdentity;
  } else {
    const generatedIdentity = generateIdentity();
    localStorage.setItem('identity', generatedIdentity);
    return generatedIdentity;
  }
}
