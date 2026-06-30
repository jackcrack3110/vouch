import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { supabase } from '../lib/supabase';

const PHRASES = ['vouching for.', 'trusting.', 'knowing.', 'meeting.'];
const reduceMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Email magic-link auth (L1) + an animated marketing landing.
 * Motion: rotating headline word, pointer-parallax blobs, aurora bg,
 * staggered entrance, self-drawing logo. Respects prefers-reduced-motion.
 */
export function PhoneAuthPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [phrase, setPhrase] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  // rotating headline word
  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setPhrase((p) => (p + 1) % PHRASES.length), 2600);
    return () => clearInterval(id);
  }, []);

  // pointer parallax (set CSS vars; cheap, no re-render)
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || !rootRef.current) return;
    const r = rootRef.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    rootRef.current.style.setProperty('--px', px.toFixed(3));
    rootRef.current.style.setProperty('--py', py.toFixed(3));
  };

  const sendLink = async () => {
    setError('');
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  };

  return (
    <div className="v-landing" ref={rootRef} onPointerMove={onMove}>
      <style>{css}</style>
      <div className="v-aurora" aria-hidden />

      <div className="v-blobs" aria-hidden>
        <span className="v-blob v-blob--coral" />
        <span className="v-blob v-blob--teal" />
        <span className="v-blob v-blob--indigo" />
      </div>

      <div className="v-content">
        <div className="v-brand v-rise" style={{ animationDelay: '.05s' }}>
          <span className="v-mark" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                className="v-check"
                d="M5 12.5l4.2 4.2L19 7"
                stroke="#fff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          Vouch
        </div>

        <h1 className="v-title v-rise" style={{ animationDelay: '.12s' }}>
          Meet people worth{' '}
          <span className="v-rotor">
            <span key={phrase} className="v-rotor__word v-accent">
              {PHRASES[phrase]}
            </span>
          </span>
        </h1>

        <p className="v-subtitle v-rise" style={{ animationDelay: '.2s' }}>
          Dating built on trust — verified profiles, real reputation, and no time-wasters.
        </p>

        <ul className="v-points v-rise" style={{ animationDelay: '.28s' }}>
          <li>
            <span className="v-dot v-dot--teal" /> Verified humans only
          </li>
          <li>
            <span className="v-dot v-dot--indigo" /> Reputation you can actually see
          </li>
          <li>
            <span className="v-dot v-dot--coral" /> Safe &amp; respectful by design
          </li>
        </ul>

        <div className="v-card v-rise" style={{ animationDelay: '.36s' }}>
          {sent ? (
            <>
              <p className="v-sent">
                <span className="v-sent-emoji" aria-hidden>
                  📧
                </span>
                Check your inbox — we sent a magic link to <strong>{email}</strong>. Open it on this
                device to continue.
              </p>
              <button className="v-btn v-btn--ghost" onClick={() => setSent(false)}>
                Use a different email
              </button>
            </>
          ) : (
            <>
              <label className="v-label" htmlFor="v-email">
                Continue with email
              </label>
              <input
                id="v-email"
                className="v-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && email.includes('@') && sendLink()}
                placeholder="you@example.com"
                autoComplete="email"
              />
              <button
                className="v-btn v-btn--primary"
                onClick={sendLink}
                disabled={busy || !email.includes('@')}
              >
                <span>{busy ? 'Sending…' : 'Send magic link'}</span>
              </button>
            </>
          )}
          {error && <p className="v-error">{error}</p>}
        </div>

        <p className="v-fine v-rise" style={{ animationDelay: '.44s' }}>
          By continuing you agree to our Terms &amp; Privacy Policy.
        </p>
      </div>
    </div>
  );
}

const css = `
.v-landing {
  position: relative;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  overflow: hidden;
  --px: 0; --py: 0;
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  background: linear-gradient(180deg, #FBFAFF 0%, #F4F2FC 100%);
  color: #1C1B2E;
}
/* slowly rotating aurora wash */
.v-aurora {
  position: absolute; inset: -40%;
  background:
    radial-gradient(40% 40% at 70% 30%, rgba(255,111,97,.30), transparent 60%),
    radial-gradient(45% 45% at 25% 75%, rgba(79,195,181,.28), transparent 60%),
    radial-gradient(35% 35% at 50% 50%, rgba(107,87,224,.20), transparent 60%);
  filter: blur(40px);
  animation: vspin 36s linear infinite;
  pointer-events: none;
}
@keyframes vspin { to { transform: rotate(360deg); } }

.v-blobs {
  position: absolute; inset: 0; pointer-events: none;
  transform: translate(calc(var(--px) * 34px), calc(var(--py) * 34px));
  transition: transform .25s ease-out;
}
.v-blob { position: absolute; border-radius: 50%; filter: blur(60px); opacity: .55; animation: vfloat 14s ease-in-out infinite; }
.v-blob--coral  { width: 320px; height: 320px; background:#FF6F61; top:-80px; right:-60px; }
.v-blob--teal   { width: 280px; height: 280px; background:#4FC3B5; bottom:-90px; left:-70px; animation-delay:-5s; }
.v-blob--indigo { width: 240px; height: 240px; background:#3A2E8C; bottom:18%; right:-90px; opacity:.30; animation-delay:-9s; }
@keyframes vfloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-20px)} }

.v-content {
  position: relative; z-index: 1; width: 100%; max-width: 440px;
  transform: translate(calc(var(--px) * -7px), calc(var(--py) * -7px));
  transition: transform .25s ease-out;
}
.v-rise { opacity: 0; animation: vrise .65s cubic-bezier(.2,.7,.2,1) forwards; }
@keyframes vrise { from{opacity:0; transform:translateY(16px)} to{opacity:1; transform:none} }

.v-brand { display:inline-flex; align-items:center; gap:9px; font-weight:800; font-size:24px; letter-spacing:-.02em; color:#3A2E8C; margin-bottom:22px; }
.v-mark { display:grid; place-items:center; width:34px; height:34px; border-radius:11px; background:linear-gradient(135deg,#3A2E8C,#5B4BD6); box-shadow:0 6px 16px rgba(58,46,140,.35); }
.v-check { stroke-dasharray: 30; stroke-dashoffset: 30; animation: vdraw .7s ease .5s forwards; }
@keyframes vdraw { to { stroke-dashoffset: 0; } }

.v-title { font-size:clamp(34px,9vw,46px); line-height:1.05; font-weight:800; letter-spacing:-.03em; margin:0 0 14px; }
.v-rotor { display:inline-grid; }
.v-rotor__word { grid-area:1/1; animation: vword .5s cubic-bezier(.2,.8,.2,1) both; }
@keyframes vword { from{opacity:0; transform:translateY(16px) rotate(2deg)} to{opacity:1; transform:none} }
.v-accent { background:linear-gradient(120deg,#FF6F61,#FF9A5A 60%,#6B57E0); -webkit-background-clip:text; background-clip:text; color:transparent; }

.v-subtitle { font-size:16px; line-height:1.5; color:#5A5870; margin:0 0 22px; max-width:36ch; }
.v-points { list-style:none; padding:0; margin:0 0 26px; display:grid; gap:10px; }
.v-points li { display:flex; align-items:center; gap:10px; font-size:15px; font-weight:600; color:#2C2B40; }
.v-dot { width:9px; height:9px; border-radius:50%; flex:none; animation: vpulse 2.4s ease-in-out infinite; }
.v-dot--teal{background:#4FC3B5} .v-dot--indigo{background:#3A2E8C; animation-delay:.4s} .v-dot--coral{background:#FF6F61; animation-delay:.8s}
@keyframes vpulse { 0%,100%{box-shadow:0 0 0 0 rgba(0,0,0,0); transform:scale(1)} 50%{transform:scale(1.25)} }

.v-card { background:rgba(255,255,255,.82); backdrop-filter:blur(10px); border:1px solid #ECEAF6; border-radius:20px; padding:20px; box-shadow:0 18px 50px rgba(28,27,46,.10); }
.v-label { display:block; font-size:13px; font-weight:700; color:#6B6A7B; margin-bottom:8px; }
.v-input { width:100%; box-sizing:border-box; padding:14px 16px; font-size:16px; border-radius:14px; border:1.5px solid #E4E3EC; outline:none; transition:border-color .15s,box-shadow .15s; font-family:inherit; }
.v-input:focus { border-color:#3A2E8C; box-shadow:0 0 0 4px rgba(58,46,140,.12); }

.v-btn { position:relative; overflow:hidden; width:100%; margin-top:12px; padding:14px 18px; font-size:16px; font-weight:700; border:none; border-radius:14px; cursor:pointer; font-family:inherit; transition:transform .12s ease, box-shadow .2s ease, opacity .2s; }
.v-btn--primary { color:#fff; background:linear-gradient(135deg,#3A2E8C,#6B57E0); box-shadow:0 10px 24px rgba(58,46,140,.30); }
.v-btn--primary:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 14px 30px rgba(58,46,140,.40); }
.v-btn--primary:disabled { opacity:.55; cursor:not-allowed; }
.v-btn--primary > span { position:relative; z-index:1; }
.v-btn--primary::after { content:''; position:absolute; top:0; left:-130%; width:60%; height:100%; background:linear-gradient(120deg,transparent,rgba(255,255,255,.45),transparent); transform:skewX(-20deg); animation:vshine 3.4s ease-in-out infinite; }
@keyframes vshine { 0%,60%{left:-130%} 100%{left:130%} }
.v-btn--ghost { background:transparent; color:#3A2E8C; margin-top:6px; }

.v-sent { margin:0 0 6px; line-height:1.5; color:#2C2B40; }
.v-sent-emoji { font-size:20px; margin-right:6px; }
.v-error { color:#E0483B; font-size:14px; margin:10px 0 0; }
.v-fine { font-size:12px; color:#9A98AA; text-align:center; margin:18px 0 0; }

@media (prefers-reduced-motion: reduce) {
  .v-aurora, .v-blob, .v-dot, .v-check, .v-rotor__word, .v-btn--primary::after { animation: none !important; }
  .v-rise { opacity:1 !important; animation:none !important; }
  .v-blobs, .v-content { transform:none !important; }
  .v-check { stroke-dashoffset: 0; }
}
`;
