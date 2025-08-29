import { clientPosition } from '../typebox';

export function canKick(
  senderPosition: clientPosition,
  receiverPosition: clientPosition,
) {
  switch (senderPosition) {
    case 'host':
      return receiverPosition === 'moderator' || receiverPosition === 'guest';
    case 'moderator':
      return receiverPosition === 'guest';
    case 'guest':
      return false;
  }
}

export function canPromote(
  senderPosition: clientPosition,
  receiverPosition?: clientPosition,
) {
  return (
    senderPosition === 'host' &&
    (receiverPosition === undefined || receiverPosition !== 'host')
  );
}

export function canDemote(
  senderPosition: clientPosition,
  receiverPosition?: clientPosition,
) {
  return (
    senderPosition === 'host' &&
    (receiverPosition === undefined || receiverPosition === 'moderator')
  );
}

export function canOpenClose(senderPosition: clientPosition) {
  return senderPosition === 'host';
}
