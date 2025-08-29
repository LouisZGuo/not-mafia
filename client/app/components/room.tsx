import type {
  clientBoundMessage,
  clientInfo,
  clientMemoMessage,
  clientPosition,
  closeMessage,
  demoteMessage,
  kickMessage,
  memo,
  openMessage,
  promoteMessage,
} from '@not-mafia/common/typebox';

import { sendMessage } from '@not-mafia/common/socket';
import { useEffect, useRef, useState } from 'react';
import {
  canDemote,
  canKick,
  canOpenClose,
  canPromote,
  generateIdentity,
  getInvalidContentsReason,
  isValidContents,
} from '@not-mafia/common/room';
import { ClientError } from '@/lib/client-error';

export default function Component({
  roomCode,
  identity,
  username,
}: {
  roomCode: string;
  identity: string;
  username: string;
}) {
  let dialogElement = useRef<HTMLDialogElement | null>(null);
  let [kickUsername, setKickUsername] = useState<string | null>(null);

  let [socket, setSocket] = useState<WebSocket | null>(null);

  let [position, setPosition] = useState<clientPosition | null>(null);
  let [clients, setClients] = useState<clientInfo[]>([]);
  let [isRoomOpen, setIsRoomOpen] = useState<boolean>(false);
  let [memos, setMemos] = useState<(memo & { sender: string })[]>([]);

  let [error, setError] = useState<[number, string] | null>(null);

  useEffect(() => {
    const socket = new WebSocket(
      `ws://sandbox:8080/room/${roomCode}` +
        `?identity=${identity}&username=${username}`,
    );
    setSocket(socket);

    const onClose = (ev: CloseEvent) => {
      setError([ev.code, ev.reason]);
      console.log(ev.code, ev.reason);
    };

    socket.addEventListener('close', onClose);
    // TODO: Remove
    socket.addEventListener('message', (ev) => console.log(ev.data));

    (async () => {
      const storedMemos: (memo & { sender: string })[] = [];

      socket.addEventListener('message', (ev) => {
        const message: clientBoundMessage = JSON.parse(ev.data);

        switch (message.type) {
          case 'room-info':
            setPosition(message.position);
            setIsRoomOpen(message.open);
            setClients(
              message.clients.sort((a, b) => {
                if (
                  a.position === 'host' ||
                  (a.position === 'moderator' && b.position === 'guest')
                ) {
                  return -1;
                } else if (
                  b.position === 'host' ||
                  (b.position === 'moderator' && a.position === 'guest')
                ) {
                  return 1;
                }

                return a.username
                  .toLocaleLowerCase()
                  .localeCompare(b.username.toLocaleLowerCase());
              }),
            );
            break;
          case 'server-memo':
            storedMemos.push({ ...message.memo, sender: message.sender });
            setMemos([...storedMemos]);
        }
      });
    })();

    return () => {
      socket.removeEventListener('close', onClose);
      socket.close();

      setError(null);
      setSocket(null);
    };
  }, [roomCode, identity, username]);

  if (error !== null) {
    const [code, reason] = error;
    return (
      <>
        <h1>{code}</h1>
        <h2>{reason}</h2>
        <button onClick={() => (window.location.href = '/')}>Go Back</button>
      </>
    );
  } else if (socket === null || position === null) {
    return (
      <>
        <h1>Loading...</h1>
      </>
    );
  }

  const clientElements = clients
    .filter((client) => client.username !== username)
    .map((client) => (
      <li key={client.username}>
        <p>{client.position} <span className='monospaced'>{client.username}</span></p>
        <p>{client.status}</p>
        <>
          {canPromote(position) && (
            <button
              onClick={() =>
                sendMessage(socket, {
                  type: 'promote',
                  username: client.username,
                } satisfies promoteMessage)
              }
            >
              Promote
            </button>
          )}
          {canDemote(position, client.position) && (
            <button
              onClick={() => {
                sendMessage(socket, {
                  type: 'demote',
                  username: client.username,
                } satisfies demoteMessage);
              }}
            >
              Demote
            </button>
          )}
          {canKick(position, client.position) && (
            <button
              onClick={() => {
                if (dialogElement.current === null) {
                  throw new ClientError('dialogElement not set');
                }
                setKickUsername(client.username);
                dialogElement.current.showModal();
              }}
            >
              Kick
            </button>
          )}
        </>
      </li>
    ));

  const memoElements = memos.map((memo) => (
    <li key={memo.identity}>
      <p>{memo.sender}</p>
      <p>{memo.contents}</p>
    </li>
  ));

  return (
    <>
      <section className='room-management'>
        <h1>
          In room <span className='monospaced'>{roomCode}</span>.
        </h1>
        <h2>{isRoomOpen ? 'Open' : 'Closed'}</h2>
        <button
          onClick={() => {
            socket.close(4200, 'Left the room');
            window.location.href = '/';
          }}
        >
          Leave Room
        </button>
        <button
          onClick={() => {
            window.location.href = '/';
          }}
        >
          Temporarily Disconnect from Room
        </button>
        {canOpenClose(position) &&
          (isRoomOpen ? (
            <button
              onClick={() => {
                sendMessage(socket, {
                  type: 'close',
                } satisfies closeMessage);
              }}
            >
              Close Room to Joining
            </button>
          ) : (
            <button
              onClick={() => {
                sendMessage(socket, {
                  type: 'open',
                } satisfies openMessage);
              }}
            >
              Open Room to Joining
            </button>
          ))}
      </section>
      <section className='chat-room'>
        <ul>{memoElements}</ul>
        <form
          className='memo-form'
          onSubmit={(ev) => {
            ev.preventDefault();

            const form = ev.currentTarget;
            const formData = new FormData(form);
            const contents = formData.get('contents');

            if (form.reportValidity()) {
              if (!isValidContents(contents))
                throw new ClientError(
                  'client-memo form validity permitted invalid contents',
                );

              sendMessage(socket, {
                type: 'client-memo',
                memo: {
                  identity: generateIdentity(),
                  contents: contents,
                },
              } satisfies clientMemoMessage);

              form.reset();
            }
          }}
        >
          <input
            name='contents'
            placeholder='Write a message here...'
            type='text'
            ref={(node) => {
              node?.setCustomValidity(
                getInvalidContentsReason(node.value) ?? '',
              );
            }}
            onInput={(ev) => {
              const node = ev.currentTarget;
              node.setCustomValidity(
                getInvalidContentsReason(node.value) ?? '',
              );
            }}
          ></input>
          <input type='submit' value='Send'></input>
        </form>
      </section>
      <section className='user-list'>
        <div>
          <h2>{position} <span className='monospaced'>{username}</span></h2>
        </div>
        <h1>Connected Users</h1>
        <ul>{clientElements}</ul>
      </section>

      <dialog ref={dialogElement}>
        <form method='dialog'>
          <h1>Kicking <span className='monospaced'>{kickUsername}</span></h1>
          <input
            name='reason'
            type='text'
            placeholder='Reason'
            ref={(node) => {
              node?.setCustomValidity(
                getInvalidContentsReason(node.value) ?? '',
              );
            }}
            onInput={(ev) => {
              ev.currentTarget.setCustomValidity(
                getInvalidContentsReason(ev.currentTarget.value) ?? '',
              );
            }}
          ></input>
          <input
            type='reset'
            value='Cancel'
            onClick={() => {
              if (dialogElement.current === null)
                throw new ClientError('dialogElement not set');
              setKickUsername(null);
              dialogElement.current.close();
            }}
          ></input>
          <input
            type='submit'
            value='Kick'
            onClick={(ev) => {
              const form = ev.currentTarget.form;

              if (form === null) {
                throw new ClientError('could not find kick form');
              } else if (kickUsername === null) {
                throw new ClientError('kickUsername not set');
              }

              if (form.reportValidity()) {
                const reason = new FormData(form).get('reason');
                if (!isValidContents(reason))
                  throw new ClientError('kick form permitted invalid reason');

                sendMessage(socket, {
                  type: 'kick',
                  username: kickUsername,
                  reason: reason,
                } satisfies kickMessage);
              }
            }}
          ></input>
        </form>
      </dialog>
    </>
  );
}
