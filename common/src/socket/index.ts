import type { WebSocket as WsWebSocket } from 'ws';

export function sendMessage(socket: WebSocket | WsWebSocket, message: unknown) {
  socket.send(JSON.stringify(message));
}
