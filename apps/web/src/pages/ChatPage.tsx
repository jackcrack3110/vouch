import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import {
  useChatHistory,
  useDeclareMet,
  useReputationEligible,
  useSendMessage,
  type ChatMessage,
} from '../lib/hooks';
import { connectSocket } from '../lib/socket';
import { ApiError } from '../lib/api';
import { Button, ErrorText, Input, Screen } from '../components/ui';
import { TrustMeter } from '../components/TrustMeter';
import { theme } from '../theme';

export function ChatPage() {
  const { id: matchId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useChatHistory(matchId);
  const { data: rep } = useReputationEligible(matchId);
  const declareMet = useDeclareMet(matchId);
  const send = useSendMessage(matchId);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const addMessage = (msg: ChatMessage) =>
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));

  // seed from history
  useEffect(() => {
    if (data) setMessages(data.messages);
  }, [data]);

  // real-time delivery
  useEffect(() => {
    let socket: Socket | undefined;
    let active = true;
    connectSocket().then((s) => {
      if (!active) return s.disconnect();
      socket = s;
      s.emit('match:join', matchId);
      s.on('message:new', (p: { matchId: string; message: ChatMessage }) => {
        if (p.matchId === matchId) addMessage(p.message);
      });
    });
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [matchId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const onSend = async () => {
    const body = text.trim();
    if (!body) return;
    setError('');
    setText('');
    try {
      const msg = await send.mutateAsync(body);
      addMessage(msg); // socket echo dedupes by id
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not send');
    }
  };

  if (isLoading || !data) return <Screen subtitle="Loading…" />;

  return (
    <Screen title={data.counterpartName}>
      <Button variant="ghost" onClick={() => navigate('/app/matches')} style={{ width: 'auto' }}>
        ← Matches
      </Button>

      {rep && (
        <div
          style={{
            margin: '8px 0',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <TrustMeter
            displayState={rep.counterpart.trust.displayState}
            badges={rep.counterpart.trust.badges}
          />
          {rep.tier !== 'NONE' && !rep.metDeclared && (
            <Button variant="ghost" style={{ width: 'auto' }} onClick={() => declareMet.mutate()}>
              We met in person
            </Button>
          )}
          {rep.canReview && (
            <Button
              variant="ghost"
              style={{ width: 'auto' }}
              onClick={() => navigate(`/app/matches/${matchId}/feedback`)}
            >
              Leave feedback
            </Button>
          )}
          <Button
            variant="ghost"
            style={{ width: 'auto', color: theme.coral }}
            onClick={() => navigate(`/app/report/${rep.counterpart.id}`)}
          >
            Report / block
          </Button>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          margin: '12px 0',
          minHeight: '50dvh',
        }}
      >
        {messages.map((m) => {
          const mine = m.senderId === data.meId;
          return (
            <div
              key={m.id}
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                background: mine ? theme.indigo : '#F1F0F8',
                color: mine ? '#fff' : theme.ink,
                padding: '8px 12px',
                borderRadius: 14,
                maxWidth: '75%',
              }}
            >
              {m.body}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {data.hint && (
        <p style={{ color: theme.muted, fontSize: 14, textAlign: 'center' }}>{data.hint}</p>
      )}

      {data.canSend && (
        <div style={{ display: 'flex', gap: 8 }}>
          <Input
            value={text}
            placeholder="Message…"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSend()}
          />
          <Button onClick={onSend} disabled={send.isPending} style={{ width: 'auto' }}>
            Send
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
