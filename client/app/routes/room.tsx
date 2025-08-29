import Room from '@/components/room';
import { getUserIdentity } from '@/lib/get-user-identity';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import '@/styles/room.css';

export default function App() {
  const [searchParams] = useSearchParams();
  const roomCode = searchParams.get('room-code');
  const username = searchParams.get('username');

  const [identity, setIdentity] = useState<string | undefined>(undefined);

  useEffect(() => {
    setIdentity(getUserIdentity());
  });

  if (!identity) {
    return (
      <>
        <h1>Retrieving identity...</h1>
      </>
    );
  } else if (!roomCode || !username) {
    return (
      <>
        <h1>What are you doing?</h1>
      </>
    );
  }

  return (
    <>
      <main>
        <Room roomCode={roomCode} identity={identity} username={username}></Room>
      </main>
    </>
  );
}
