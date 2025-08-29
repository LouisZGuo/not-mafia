import {
  serverBoundMessageSchema,
  type clientBoundMessage,
  type clientPosition,
  type serverBoundMessage,
} from '@not-mafia/common/typebox';

import { ServerError } from '@/lib/server-error';
import { WebSocket } from 'ws';
import { Value } from '@sinclair/typebox/value';

type connectionState =
  | {
      status: 'connected';
      socket: WebSocket;
    }
  | {
      status: 'disconnected';
      timeout: NodeJS.Timeout;
    }
  | {
      status: 'unusable';
    };

/**
 * A Client represents a user in a room, whether they have an active connection
 *   to the room or not.
 *
 * One user may be associated with multiple Clients on the server, but every
 *   room must only have one Client per user (i.e. a user may be connected to
 *   multiple rooms, but may only be connected to any of those rooms once)
 */

export class Client {
  readonly identity: string;

  protected _username: string;
  protected _position: clientPosition;

  protected _connectionState: connectionState;

  public constructor(
    identity: string,
    username: string,
    position: clientPosition,
    connectionState: connectionState,
  ) {
    this.identity = identity;
    this._username = username;
    this._position = position;
    this._connectionState = connectionState;
  }

  public get username(): string {
    return this._username;
  }

  public get position(): clientPosition {
    return this._position;
  }

  public get status(): connectionState['status'] {
    return this._connectionState.status;
  }

  /**
   * Attaches a WebSocket to this Client and updates its username if it is
   *   disconnected. Throws an error if the Client is not disconnected.
   *
   * @param socket
   */
  public rejoin(socket: WebSocket, username: string) {
    if (this._connectionState.status !== 'disconnected')
      throw new Error(
        `attempted to attach a socket to a Client ` +
          `that was ${this._connectionState.status}`,
      );

    clearTimeout(this._connectionState.timeout);
    this._connectionState = {
      status: 'connected',
      socket: socket,
    };
    this._username = username;
  }

  /**
   * Attaches event listeners to this Client if it is connected, and throws a
   *   ServerError otherwise.
   *
   * @param messageListener The listener called when a valid message is received
   * @param closeListener The listener called when the WebSocket is closed
   * @param errorCallback The function used to kick the WebSocket when an invalid
   *   message is received
   */
  public setupEventListeners(
    messageListener: (message: serverBoundMessage) => void,
    closeListener: (code: number, reason: string) => void,
    errorCallback: () => void,
  ): void {
    if (this._connectionState.status !== 'connected')
      throw new ServerError(
        `attempted to attach event listeners to a Client ` +
          `that was ${this._connectionState.status}`,
      );

    this._connectionState.socket.addEventListener('close', (ev) => {
      closeListener(ev.code, ev.reason);
    });

    this._connectionState.socket.addEventListener('message', (ev) => {
      const message = JSON.parse(ev.data.toString());
      if (!Value.Check(serverBoundMessageSchema, message)) errorCallback();

      messageListener(message);
    });
  }

  /**
   * Sends a message to this Client. Throws an error if the Client is not
   *   connected.
   *
   * @param message The message to send to this Client
   */
  public sendMessage(message: clientBoundMessage): void {
    if (this._connectionState.status !== 'connected')
      throw new ServerError(
        `attempted to send a message to a Client ` +
          `that was ${this._connectionState.status}`,
      );

    this._connectionState.socket.send(JSON.stringify(message));
  }

  /**
   * Promotes a client from a guest to a moderator, or a moderator to host.
   *   Throws an error if promoting a host.
   */
  public promote() {
    switch (this._position) {
      case 'guest':
        this._position = 'moderator';
        break;
      case 'moderator':
        this._position = 'host';
        break;
      case 'host':
        throw new ServerError('attempted to promote a host');
    }
  }

  /**
   * Demotes a client from a host to a moderator, or a moderator to a guest.
   *   Throws an error if demoting a guest.
   */
  public demote() {
    switch (this._position) {
      case 'guest':
        throw new ServerError('attempted to demote a guest');
      case 'moderator':
        this._position = 'guest';
        break;
      case 'host':
        this._position = 'moderator';
        break;
    }
  }

  /**
   * Cancels the disconnect timeout of this Client if it is disconnected. Throws
   *   an error if the Client is not disconnected.
   */
  public cancelTimeout(): void {
    if (this._connectionState.status !== 'disconnected')
      throw new ServerError(
        `attempted to cancel the disconnect timer of a ` +
          `Client that was ${this._connectionState.status}`,
      );

    clearTimeout(this._connectionState.timeout);
  }

  /**
   * Sets this Client's state to disconnected. Fails if this Client is not
   *   connected or if the WebSocket is not closed.
   */
  public disconnect(timeout: NodeJS.Timeout) {
    if (this._connectionState.status !== 'connected')
      throw new ServerError(
        `attempted to disconnect a Client that ` +
          `was ${this._connectionState.status}`,
      );
    else if (this._connectionState.socket.readyState !== WebSocket.CLOSED)
      throw new ServerError(
        `attempted to disconnect a Client with WebSocket ` +
          `readyState ${this._connectionState.socket.readyState}`,
      );
    this._connectionState = {
      status: 'disconnected',
      timeout,
    };
  }

  /**
   * If this Client is connected, closes the WebSocket, sending a close code and
   *   a reason, then sets the Client's connection state to unusable. If this
   *   Client is not connected, a ServerError is thrown.
   */
  public disconnectAndRenderUnusable(code: number, reason: string): void {
    if (this._connectionState.status !== 'connected')
      throw new ServerError(
        `attempted to disconnect a Client that ` +
          `was ${this._connectionState.status}`,
      );

    this._connectionState.socket.close(code, reason);
    this._connectionState = { status: 'unusable' };
  }

  /**
   * Sets this Client's connection state to be unusable if the client is
   *   disconnected, and throws a ServerError if the Client is not disconnected.
   */
  public renderUnusable(): void {
    if (this._connectionState.status !== 'disconnected')
      throw new ServerError(
        `attempted to render a Client unusable ` +
          `that was ${this._connectionState.status}`,
      );

    this._connectionState = { status: 'unusable' };
  }
}
