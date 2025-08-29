import { Room } from '@/lib/room';
import {
  getInvalidRoomCodeReason,
  getInvalidUsernameReason,
  isValidIdentity,
  isValidRoomCode,
  isValidUsername,
} from '@not-mafia/common/room';
import { Router, urlencoded } from 'express';

// TODO: Clean up repeated code
export default function route(roomsMap: Map<string, Room>) {
  const route = Router();

  route.use('/', urlencoded());
  route.post('/', (req, res) => {
    const roomCode = req.body['room-code'] as unknown;
    const hostIdentity = req.body['host-identity'] as unknown;
    const hostUsername = req.body['host-username'] as unknown;

    if (!isValidRoomCode(roomCode)) {
      res.writeHead(400, {
        'access-control-allow-origin': 'http://localhost:5173',
        'content-type': 'text/plain',
      });
      res.write(
        `Invalid room-code field: ${getInvalidRoomCodeReason(roomCode)}`,
      );
      res.end();
      return;
    } else if (!isValidIdentity(hostIdentity)) {
      res.writeHead(400, {
        'access-control-allow-origin': 'http://localhost:5173',
        'content-type': 'text/plain',
      });
      res.write('Invalid host-identity field');
      res.end();
      return;
    } else if (!isValidUsername(hostUsername)) {
      res.writeHead(400, {
        'access-control-allow-origin': 'http://localhost:5173',
        'content-type': 'text/plain',
      });
      res.write(
        `Invalid host-username field: ${getInvalidUsernameReason(
          hostUsername,
        )}`,
      );
      res.end();
      return;
    }

    if (roomsMap.has(roomCode)) {
      res.writeHead(409, {
        'access-control-allow-origin': 'http://localhost:5173',
        'content-type': 'text/plain',
      });
      res.write('Room already exists');
      res.end();
      return;
    }

    roomsMap.set(
      roomCode,
      new Room(roomCode, roomsMap, hostIdentity, hostUsername),
    );
    res.writeHead(201, {
      'access-control-allow-origin': 'http://localhost:5173',
      location: `/room/${roomCode}`,
    });
    res.end();
  });

  return route;
}
