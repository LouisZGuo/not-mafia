import { getUserIdentity } from '@/lib/get-user-identity';
import {
  getInvalidRoomCodeReason,
  getInvalidUsernameReason,
} from '@not-mafia/common/room';

function setInputClass(el: HTMLInputElement) {
  if (el.value === '') {
    el.classList.remove('valid', 'invalid');
  } else if (el.checkValidity()) {
    el.classList.remove('invalid');
    el.classList.add('valid');
  } else {
    el.classList.remove('valid');
    el.classList.add('invalid');
  }
}

function validateRoomCodeInput(el: HTMLInputElement): void {
  const reason = getInvalidRoomCodeReason(el.value);
  el.setCustomValidity(reason ?? '');
  setInputClass(el);
}

function validateUsernameInput(el: HTMLInputElement): void {
  const reason = getInvalidUsernameReason(el.value);
  el.setCustomValidity(reason ?? '');
  setInputClass(el);
}

export default function Component() {
  return (
    <>
      <form acceptCharset='utf-8'>
        <label>
          <span>Room Code</span>
          <input
            name='room-code'
            type='text'
            ref={(node) => {
              if (node !== null) validateRoomCodeInput(node);
            }}
            onInput={(ev) => validateRoomCodeInput(ev.currentTarget)}
          ></input>
        </label>
        <label>
          <span>Username</span>
          <input
            name='username'
            type='text'
            ref={(node) => {
              if (node !== null) validateUsernameInput(node);
            }}
            onInput={(ev) => validateUsernameInput(ev.currentTarget)}
          ></input>
        </label>
        <input
          type='submit'
          value='Create Room'
          onClick={async (ev) => {
            ev.preventDefault();

            const form = ev.currentTarget.form;
            if (form === null) {
              throw new Error(
                'Internal error: access-room is missing elements',
              );
            }

            if (form.reportValidity()) {
              const formData = new FormData(form);
              const roomCode = formData.get('room-code');
              const identity = getUserIdentity();
              const username = formData.get('username');

              if (
                typeof roomCode !== 'string' ||
                typeof username !== 'string'
              ) {
                throw new Error(
                  'Internal error: validity checks did not check for strings',
                );
              }

              const response = await fetch('http://sandbox:8080/create-room', {
                method: 'POST',
                body: new URLSearchParams({
                  'room-code': roomCode,
                  'host-identity': identity,
                  'host-username': username,
                }),
              });

              if (response.status == 201) {
                window.location.href = `/room?room-code=${roomCode}&username=${username}`;
              }
            }
          }}
        ></input>
        <input type='submit' value='Join Room' formAction='/room'></input>
      </form>
    </>
  );
}
