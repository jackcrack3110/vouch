import { io, type Socket } from 'socket.io-client';
import { supabase } from './supabase';

/**
 * Connect to the chat gateway with the current Supabase access token.
 * One socket per chat screen; disconnect on unmount.
 */
export async function connectSocket(): Promise<Socket> {
  const { data } = await supabase.auth.getSession();
  const url = import.meta.env.VITE_API_URL ?? 'http://localhost:3333';
  return io(url, {
    auth: { token: data.session?.access_token ?? '' },
    transports: ['websocket'],
  });
}
