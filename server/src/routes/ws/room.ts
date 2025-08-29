import type { IncomingMessage } from 'http';
import type { Room } from '@/lib/room';

import { isValidIdentity, isValidUsername } from '@not-mafia/common/room';

import { WebSocket } from 'ws';

export default function handleRoomConnection(
  roomPathPrefix: string,
  roomsMap: Map<string, Room>,
) {
  return (socket: WebSocket, req: IncomingMessage & { url: string }) => {
    const reqUrl = new URL(`http://localhost${req.url}`);

    const roomCode = reqUrl.pathname.substring(roomPathPrefix.length);

    const identity = reqUrl.searchParams.get('identity');
    const username = reqUrl.searchParams.get('username');

    if (!isValidIdentity(identity)) {
      socket.close(4401, 'Invalid search param `identity`');
      return;
    } else if (!isValidUsername(username)) {
      socket.close(4401, 'Invalid search param `username`');
      return;
    }

    const room = roomsMap.get(roomCode);
    if (!room) {
      socket.close(4402, 'Room not found');
      return;
    }

    room.connectWebSocket(socket, identity, username);
  };
}
