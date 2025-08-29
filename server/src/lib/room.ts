import type { WebSocket } from 'ws';

import { Client } from '@/lib/client';
import { ServerError } from '@/lib/server-error';
import type {
  clientBoundMessage,
  clientInfo,
  roomInfoMessage,
  serverBoundMessage,
  serverMemoMessage,
} from '@not-mafia/common/typebox';
import {
  canDemote,
  canKick,
  canOpenClose,
  canPromote,
  getInvalidUsernameReason,
  isValidContents,
  isValidIdentity,
  isValidUsername,
} from '@not-mafia/common/room';

/**
 * A Room is a virtual area where multiple users can gather to talk.
 *
 * A Room has exactly one host Client, who has the highest permission level.
 */
export class Room {
  protected readonly roomCode: string;
  protected readonly roomsMap: Map<string, Room>;

  protected maxClients: number;
  protected disconnectTimeout: number;
  protected isOpen: boolean;

  private readonly clients: Set<Client>;
  private readonly clientsByIdentity: Map<string, Client>;
  private readonly clientsByUsername: Map<string, Client>;

  public constructor(
    roomCode: string,
    roomsMap: Map<string, Room>,
    hostIdentity: string,
    hostUsername: string,
  ) {
    this.roomCode = roomCode;
    this.roomsMap = roomsMap;

    this.maxClients = 24;
    this.disconnectTimeout = 2 * 1000;
    this.isOpen = true;

    const hostClient = new Client(hostIdentity, hostUsername, 'host', {
      status: 'disconnected',
      timeout: this.createDisconnectTimeout(hostIdentity),
    });
    this.clients = new Set([hostClient]);
    this.clientsByIdentity = new Map([[hostIdentity, hostClient]]);
    this.clientsByUsername = new Map([[hostUsername, hostClient]]);
  }

  /**
   * Removes an unusable Client from the Room, and if the Client was the host,
   *   find a suitable replacement, removing the room from roomsMap if no
   *   replacement could be found.
   * Throws a ServerError if the Client is not unusable or is not present in the
   *   Room.
   *
   * @param client The client to remove from the Room
   */
  protected removeUnusableClient(client: Client): void {
    if (client.status !== 'unusable')
      throw new ServerError(
        'attempted to remove a client that was not unusable',
      );

    if (!this.clients.delete(client))
      throw new ServerError(
        'attempted to remove client from clients Set,' +
          'but client was not in the Set',
      );
    else if (!this.clientsByIdentity.delete(client.identity))
      throw new ServerError(
        'attempted to remove client from clientsByIdentity Map,' +
          'but client was not in the Map',
      );
    else if (!this.clientsByUsername.delete(client.username))
      throw new ServerError(
        'attempted to remove client from clientsByUsername Map,' +
          'but client was not in the Map',
      );

    if (client.position === 'host') {
      let guestCandidate: Client | null = null;

      for (const client of this.clients) {
        if (client.position === 'moderator') {
          client.promote();
          return;
        } else {
          guestCandidate = client;
        }
      }

      if (guestCandidate === null) {
        if (!this.roomsMap.delete(this.roomCode))
          throw new ServerError(
            'attempted to delete room from roomsMap, but no entry was found',
          );
      } else {
        guestCandidate.promote();
        guestCandidate.promote();
      }
    }
  }

  /**
   * Sets and returns a NodeJS.Timeout to remove a client after a period of time
   *   time dictated by disconnectTimeout.
   *
   * Uses an identity instead of a Client object to be able to create the
   *   timeout inside of the Client constructor.
   *
   * @param identity A valid identity for which to create the Timeout
   */
  protected createDisconnectTimeout(identity: string): NodeJS.Timeout {
    return setTimeout(() => {
      const client = this.clientsByIdentity.get(identity);

      if (client === undefined) {
        throw new ServerError(
          'attempted to find client with identity, but none was found',
        );
      }
      if (client.status !== 'disconnected')
        throw new ServerError(
          'client reached disconnect timeout, but was not disconnected',
        );

      client.renderUnusable();
      this.removeUnusableClient(client);
      this.broadcastInfo();
    }, this.disconnectTimeout);
  }

  /**
   * Sends a message to every Client connected to the room.
   *
   * @param messageFunction Function that takes a client and returns a message
   *   to send to the client
   */
  protected broadcast(
    messageFunction: (client: Client) => clientBoundMessage,
  ): void {
    for (const client of this.clients) {
      if (client.status === 'connected') {
        client.sendMessage(messageFunction(client));
      }
    }
  }

  /**
   * Sends a roomInfoMessage about this room to every Client connected to the
   *   room.
   */
  protected broadcastInfo(): void {
    this.broadcast((client) => {
      return {
        type: 'room-info',
        position: client.position,
        open: this.isOpen,
        clients: Array.from(this.clients)
          .filter((source) => source !== client)
          .map((source) => {
            if (source.status === 'unusable')
              throw new ServerError(
                'attempted to get clientInfo from unusable Client',
              );

            return {
              position: source.position,
              status: source.status,
              username: source.username,
            } satisfies clientInfo;
          }),
      } satisfies roomInfoMessage;
    });
  }

  /**
   * Returns a message listener for the client provided.
   *
   * The listener updates the state of this Room, the Client and any Clients
   *   named by username, and sends an roomInfoMessage broadcast when necessary.
   *
   * @param client The client to attach the listener
   * @returns A listener that responds to a message
   */
  protected createMessageListener(
    client: Client,
  ): (message: serverBoundMessage) => void {
    return (message: serverBoundMessage) => {
      if (
        message.type === 'kick' ||
        message.type === 'promote' ||
        message.type === 'demote'
      ) {
        const usernameReason = getInvalidUsernameReason(message.username);
        if (usernameReason !== null) {
          this.kick(client, 4407, `Invalid username: ${usernameReason}`);
          return;
        }
      }

      switch (message.type) {
        case 'client-memo':
          if (!isValidContents(message.memo.contents)) {
            this.kick(client, 4407, 'Invalid memo contents');
          } else if (!isValidIdentity(message.memo.identity)) {
            this.kick(client, 4407, 'Invalid memo identity');
          } else {
            this.broadcast(() => {
              return {
                type: 'server-memo',
                sender: client.username,
                memo: message.memo,
              } satisfies serverMemoMessage;
            });
          }
          break;
        case 'kick':
          if (!isValidUsername(message.username)) {
            this.kick(client, 4407, 'Invalid username when kicking');
          } else {
            const kickReceiver = this.clientsByUsername.get(message.username);

            if (kickReceiver && kickReceiver.status === 'connected') {
              if (canKick(client.position, kickReceiver.position)) {
                this.kick(kickReceiver, 4201, message.reason);
              } else {
                this.kick(
                  client,
                  4408,
                  'Insufficient permissions: attempted to kick',
                );
              }
            }
          }
          break;
        case 'promote':
          if (!isValidUsername(message.username)) {
            this.kick(client, 4407, 'Invalid username when promoting');
          } else {
            const promotionReceiver = this.clientsByUsername.get(
              message.username,
            );
            if (promotionReceiver) {
              if (canPromote(client.position, promotionReceiver.position)) {
                promotionReceiver.promote();
                if (promotionReceiver.position === 'host') {
                  client.demote();
                }
              } else {
                this.kick(
                  client,
                  4408,
                  'Insufficient permissions: attempted to promote',
                );
              }
            }
          }
          break;
        case 'demote':
          const demotionReceiver = this.clientsByUsername.get(message.username);
          if (demotionReceiver) {
            if (canDemote(client.position, demotionReceiver.position)) {
              demotionReceiver.demote();
            } else {
              this.kick(
                client,
                4408,
                'Insufficient permissions: attempted to demote',
              );
            }
          }
          break;
        case 'open':
          if (canOpenClose(client.position)) {
            this.isOpen = true;
          } else {
            this.kick(
              client,
              4408,
              'Insufficient permissions: attempted to open room',
            );
          }
          break;
        case 'close':
          if (canOpenClose(client.position)) {
            this.isOpen = false;
          } else {
            this.kick(
              client,
              4408,
              'Insufficient permissions: attempted to close room',
            );
          }
          break;
      }

      // Duct tape
      if (message.type !== 'client-memo') this.broadcastInfo();
    };
  }

  /**
   * Returns a socket close listener for the client provided.
   *
   * The listener updates the state of this Room, the Client and any Clients
   *   named by username, and sends an roomInfoMessage broadcast when necessary.
   *
   * @param client The client to attach the listener
   * @returns A listener that responds to a message
   */
  protected createCloseListener(
    client: Client,
  ): (code: number, reason: string) => void {
    return (code: number) => {
      if (client.status === 'connected') {
        if (code === 4200) {
          // Since the client already closed the connection, the close message
          //   shouldn't matter
          client.disconnectAndRenderUnusable(4200, 'Left the room');
          this.removeUnusableClient(client);
        } else {
          client.disconnect(this.createDisconnectTimeout(client.identity));
        }

        this.broadcastInfo();
      }
    };
  }

  /**
   * Sets up event listeners for a Client.
   * A listener is attached on a readable message being sent, and the client
   *   WebSocket closing. Additionally, a callback is provided in case an
   *   invalid message is sent.
   *
   * @param client The Client for which to set up event listeners
   */
  protected setupClientEventListeners(client: Client): void {
    client.setupEventListeners(
      this.createMessageListener(client),
      this.createCloseListener(client),
      () => {
        this.kick(client, 4407, 'Invalid message');
        this.broadcastInfo();
      },
    );
  }

  /**
   * Closes a connected client's connection, sending the close code and reason,
   *   and removes the client from the Room. Throws an error if the client is
   *   not connected.
   *
   * @param client The client to kick
   * @param code The close code to send
   * @param reason The close reason to send
   */
  protected kick(client: Client, code: number, reason: string): void {
    if (client.status !== 'connected')
      throw new ServerError(
        'attempted to kick client, but client was not connected',
      );

    client.disconnectAndRenderUnusable(code, reason);
    this.removeUnusableClient(client);
  }

  /**
   * Attempts to connect a user's WebSocket to this Room, closing the WebSocket
   *   if it is unable to, and broadcasting a roomInfoMessage.
   *
   * @param socket The socket to connect to the Room
   * @param identity The user's identity
   * @param username The username's identity
   */
  public connectWebSocket(
    socket: WebSocket,
    identity: string,
    username: string,
  ): void {
    const foundClient = this.clientsByIdentity.get(identity);

    if (foundClient === undefined) {
      if (this.isFull()) {
        socket.close(4403, 'Room is full');
        return;
      } else if (!this.isOpen) {
        socket.close(4404, 'Room is closed');
        return;
      } else if (this.clientsByUsername.has(username)) {
        socket.close(4406, 'Username is already in use');
        return;
      }

      const client = new Client(identity, username, 'guest', {
        status: 'connected',
        socket,
      });

      this.clients.add(client);
      this.clientsByIdentity.set(identity, client);
      this.clientsByUsername.set(username, client);
      client.setupEventListeners(
        this.createMessageListener(client),
        this.createCloseListener(client),
        () => {
          this.kick(client, 4407, 'Invalid message');
          this.broadcastInfo();
        },
      );
    } else {
      if (foundClient.status === 'connected') {
        socket.close(
          4405,
          'Already connected to this room from another location',
        );
        return;
      } else if (
        username !== foundClient.username &&
        this.clientsByUsername.has(username)
      ) {
        socket.close(4406, 'Username is already in use');
        return;
      }

      foundClient.rejoin(socket, username);
      foundClient.setupEventListeners(
        this.createMessageListener(foundClient),
        this.createCloseListener(foundClient),
        () => {
          this.kick(foundClient, 4407, 'Invalid message');
          this.broadcastInfo();
        },
      );
    }

    this.broadcastInfo();
  }

  /**
   * Returns true if the room is full, and false otherwise.
   */
  public isFull(): boolean {
    return this.clients.size >= this.maxClients;
  }
}
