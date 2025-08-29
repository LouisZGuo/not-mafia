import type { Room } from '@/lib/room';

import createRoomRoute from '@/routes/express/create-room';
import roomRoute from '@/routes/ws/room';

import express from 'express';
import { createServer, IncomingMessage } from 'http';
import { WebSocketServer } from 'ws';

if (!process.env.HOST) {
  throw new Error('Missing env var `HOST`');
} else if (!process.env.PORT) {
  throw new Error('Missing env var `PORT`');
}
const HOST = process.env.HOST;
const PORT = process.env.PORT;

const expressApp = express();

const wsServer = new WebSocketServer({
  noServer: true,
});

const server = createServer(expressApp);

server.on('upgrade', (req, socket, head) => {
  const roomPathPrefix = '/room/';

  if (req.url?.startsWith(roomPathPrefix)) {
    wsServer.handleUpgrade(req, socket, head, (ws) =>
      roomRoute(roomPathPrefix, roomsMap)(
        ws,
        req as IncomingMessage & { url: string },
      ),
    );
    return;
  }

  socket.write(`HTTP/${req.httpVersion} 404 Not Found\r\n`);
  socket.end();
});

const roomsMap = new Map<string, Room>();

expressApp.use('/create-room', createRoomRoute(roomsMap));

server.listen(PORT);
