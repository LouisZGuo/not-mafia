export * from './identity';
export * from './permissions';

export function getInvalidContentsReason(contents: unknown): string | null {
  if (typeof contents !== 'string') {
    return `Wrong contents type: expected string, got ${typeof contents}`;
  } else if (contents.length <= 0 || contents.length > 254) {
    return 'Contents must be between 1 and 254 characters';
  }
  return null;
}

export function isValidContents(contents: unknown): contents is string {
  return getInvalidContentsReason(contents) === null;
}

export function getInvalidRoomCodeReason(roomCode: unknown): string | null {
  if (typeof roomCode !== 'string') {
    return `Wrong room code type: expected string, got ${typeof roomCode}`;
  } else if (roomCode.length <= 0 || roomCode.length > 32) {
    return 'Username must be between 1 and 32 characters';
  } else if (roomCode.match(/^(\w|-)+$/) === null) {
    return (
      'Room code must only consist of letters, ' +
      'numbers, dashes and underscores'
    );
  }
  return null;
}

export function isValidRoomCode(roomCode: unknown): roomCode is string {
  return getInvalidRoomCodeReason(roomCode) === null;
}

export function getInvalidUsernameReason(username: unknown): string | null {
  if (typeof username !== 'string') {
    return `Wrong username type: expected string, got ${typeof username}`;
  } else if (username.length <= 0 || username.length > 16) {
    return 'Username must be between 1 and 16 characters';
  } else if (username.match(/^(\w|-)+$/) === null) {
    return (
      'Room code must only consist of letters, ' +
      'numbers, dashes and underscores'
    );
  }
  return null;
}

export function isValidUsername(username: unknown): username is string {
  return getInvalidUsernameReason(username) === null;
}
