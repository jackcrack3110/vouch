import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { supabase } from '../lib/supabase';

const PHRASES = ['vouching for.', 'trusting.', 'knowing.', 'falling for.'];

// live "trust activity" ticker — fake-but-believable social proof
const TICKER = [
  'Aanya vouched for Rohan ✓',
  'Meera rated Arjun ⭐ Respectful',
  '🌱 Priya is building her reputation',
  'Vikram earned 💬 Great communicator',
  'Sana confirmed “We met” 🤝',
  'Diya verified her identity ✅',
];
const reduceMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Free, unwatermarked Indian portraits from Pexels (verified by hand: 2 women,
// 2 men, all young adults). Free to use; for production with real "user"
// framing, swap in your own / model-released brand photography.
const photo = (id: number, w = 480, h = 620) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`;

// each card flips to reveal a 2nd person — fronts are clean headshots,
// backs show personality (fairer-skinned women, an adventurer, a dog lover).
const PEOPLE = [
  {
    cls: 'c1',
    tint: '#FF6F61',
    front: { src: photo(33718198), name: 'Aanya, 27', chip: '✓ Verified' },
    back: { src: photo(31772504), name: 'Priya, 26', chip: '✓ Verified' },
  },
  {
    cls: 'c2',
    tint: '#4FC3B5',
    front: { src: photo(8134707), name: 'Karan, 30', chip: '⭐ Respectful' },
    back: { src: photo(810848), name: 'Vikram, 30', chip: '🏔️ Adventurer' },
  },
  {
    cls: 'c3',
    tint: '#6B57E0',
    front: { src: photo(6039902), name: 'Meera, 29', chip: '💬 Great chat' },
    back: { src: photo(20128958), name: 'Sana, 28', chip: '🐶 Dog person' },
  },
  {
    cls: 'c4',
    tint: '#FF9A5A',
    front: { src: photo(9779906), name: 'Arjun, 33', chip: '✓ Verified' },
    back: { src: photo(37319357), name: 'Diya, 27', chip: '🌸 Genuine' },
  },
];

const FACES = [33718198, 8134707, 6039902, 9779906, 31772504, 810848].map((id) =>
  photo(id, 120, 120),
);

export function PhoneAuthPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [phrase, setPhrase] = useState(0);
  const [flipped, setFlipped] = useState<Set<number>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);

  const toggle = (i: number) =>
    setFlipped((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setTick((t) => (t + 1) % TICKER.length), 3200);
    return () => clearInterval(id);
  }, []);

  // CTA cursor-glow: a soft highlight follows the pointer across the button
  const onBtnMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (reduceMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setPhrase((p) => (p + 1) % PHRASES.length), 2600);
    return () => clearInterval(id);
  }, []);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || !rootRef.current) return;
    const r = rootRef.current.getBoundingClientRect();
    rootRef.current.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    rootRef.current.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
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

  const hideImg = (e: { currentTarget: HTMLImageElement }) => (e.currentTarget.style.opacity = '0');

  return (
    <div className="land" ref={rootRef} onPointerMove={onMove}>
      <style>{css}</style>

      <div className="land-bg" aria-hidden>
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
        <span className="blob b4" />
      </div>

      <header className="land-nav">
        <div className="brand">
          <span className="mark" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12.5l4.2 4.2L19 7"
                stroke="#fff"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          Vouch
        </div>
      </header>

      <main className="land-hero">
        <section className="copy">
          <span className="eyebrow">
            <span className="eb-heart">💜</span> Trust-first dating
          </span>
          <h1 className="title">
            Meet people worth{' '}
            <span className="rotor">
              <span key={phrase} className="rotor-word">
                {PHRASES[phrase]}
              </span>
            </span>
          </h1>
          <p className="sub">
            Verified profiles, real reputation, and zero time-wasters. Dating finally has
            accountability.
          </p>

          <div className="cta">
            {sent ? (
              <div className="sent">
                <span style={{ fontSize: 22 }}>📧</span> Magic link sent to <strong>{email}</strong>
                . Open it on this device.
                <button
                  className="btn ghost"
                  onClick={() => setSent(false)}
                  style={{ marginTop: 10 }}
                >
                  Use a different email
                </button>
              </div>
            ) : (
              <>
                <label className="lbl" htmlFor="em">
                  Continue with email
                </label>
                <div className="cta-row">
                  <input
                    id="em"
                    className="inp"
                    type="email"
                    value={email}
                    placeholder="you@example.com"
                    autoComplete="email"
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && email.includes('@') && sendLink()}
                  />
                  <button
                    className="btn primary"
                    onClick={sendLink}
                    onPointerMove={onBtnMove}
                    disabled={busy || !email.includes('@')}
                  >
                    <span>{busy ? 'Sending…' : 'Get started'}</span>
                  </button>
                </div>
              </>
            )}
            {error && <p className="err">{error}</p>}
          </div>

          <div className="chips">
            <span className="chip teal">✓ Verified humans</span>
            <span className="chip indigo">⭐ Real reputation</span>
            <span className="chip coral">🛡️ Safe by design</span>
          </div>
        </section>

        <section className="collage">
          {PEOPLE.map((p, i) => (
            <div
              key={p.cls}
              className={`pc ${p.cls} ${flipped.has(i) ? 'flipped' : ''}`}
              onClick={() => toggle(i)}
            >
              <div className="pc-inner">
                <figure
                  className="pc-face"
                  style={{ background: `linear-gradient(150deg, ${p.tint}, #2a2350)` }}
                >
                  <img src={p.front.src} alt="" loading="lazy" onError={hideImg} />
                  <span className="pc-badge">{p.front.chip}</span>
                  <figcaption>
                    <span className="pc-name">{p.front.name}</span>
                  </figcaption>
                </figure>
                <figure
                  className="pc-face back"
                  style={{ background: `linear-gradient(150deg, #2a2350, ${p.tint})` }}
                >
                  <img src={p.back.src} alt="" loading="lazy" onError={hideImg} />
                  <span className="pc-badge">{p.back.chip}</span>
                  <figcaption>
                    <span className="pc-name">{p.back.name}</span>
                  </figcaption>
                </figure>
              </div>
            </div>
          ))}
          <div className="spark s1">💜</div>
          <div className="spark s2">✨</div>
          <div className="spark s3">⭐</div>
        </section>
      </main>

      <div className="marquee" aria-hidden>
        <div className="track">
          {[...FACES, ...FACES].map((f, i) => (
            <img key={i} src={f} alt="" loading="lazy" onError={hideImg} />
          ))}
        </div>
        <span className="marquee-label">Thousands meeting with trust</span>
      </div>

      <div className="ticker" aria-hidden>
        <span className="ticker-dot" />
        <span key={tick} className="ticker-text">
          {TICKER[tick]}
        </span>
      </div>
    </div>
  );
}

const css = `
.land{position:relative;min-height:100dvh;overflow-x:clip;--px:0;--py:0;
  font-family:'Plus Jakarta Sans',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1C1B2E;
  background:linear-gradient(165deg,#FFF4F0 0%,#F3F0FF 45%,#EAFBF6 100%);}
.land-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;
  transform:translate(calc(var(--px)*26px),calc(var(--py)*26px));transition:transform .25s ease-out}
.blob{position:absolute;border-radius:50%;filter:blur(70px);opacity:.6;animation:flo 15s ease-in-out infinite}
.b1{width:380px;height:380px;background:#FF6F61;top:-90px;right:6%}
.b2{width:340px;height:340px;background:#6B57E0;bottom:-110px;left:-60px;animation-delay:-4s}
.b3{width:300px;height:300px;background:#4FC3B5;top:30%;left:38%;opacity:.45;animation-delay:-8s}
.b4{width:280px;height:280px;background:#FF9A5A;bottom:10%;right:-70px;opacity:.5;animation-delay:-11s}
@keyframes flo{0%,100%{transform:translateY(0)}50%{transform:translateY(-22px)}}

.land-nav{position:relative;z-index:3;padding:22px 26px}
.brand{display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:22px;letter-spacing:-.02em;color:#3A2E8C}
.mark{display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,#3A2E8C,#6B57E0);box-shadow:0 6px 16px rgba(58,46,140,.35)}

.land-hero{position:relative;z-index:2;max-width:1160px;margin:0 auto;padding:8px 30px 24px;
  display:grid;grid-template-columns:1.05fr .95fr;gap:40px;align-items:center}
.copy{animation:rise .6s cubic-bezier(.2,.7,.2,1) both}
.eyebrow{display:inline-block;background:#fff;border:1px solid #ECEAF6;color:#6B57E0;font-weight:700;font-size:13px;
  padding:7px 14px;border-radius:999px;box-shadow:0 6px 18px rgba(58,46,140,.08);margin-bottom:16px}
.title{font-size:clamp(38px,5.4vw,60px);line-height:1.1;font-weight:800;letter-spacing:-.035em;margin:0 0 18px}
.rotor{display:inline-grid;padding-bottom:.18em;overflow:visible}
.rotor-word{grid-area:1/1;line-height:1.16;padding:0 .06em .08em;
  background:linear-gradient(110deg,#FF6F61,#FF9A5A 40%,#6B57E0 80%,#FF6F61);background-size:220% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;
  animation:word .5s cubic-bezier(.2,.8,.2,1) both, sheen 6s ease-in-out infinite}
@keyframes word{from{opacity:0;transform:translateY(18px) rotate(2deg)}to{opacity:1;transform:none}}
@keyframes sheen{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
.sub{font-size:17px;line-height:1.55;color:#54526a;max-width:44ch;margin:0 0 24px}

.cta{background:rgba(255,255,255,.82);backdrop-filter:blur(10px);border:1px solid #ECEAF6;border-radius:20px;
  padding:18px;box-shadow:0 20px 50px rgba(28,27,46,.12);max-width:440px}
.lbl{display:block;font-size:13px;font-weight:700;color:#6B6A7B;margin-bottom:8px}
.cta-row{display:flex;flex-direction:column;gap:12px}
.inp{width:100%;box-sizing:border-box;padding:17px 18px;font-size:17px;border-radius:14px;border:1.5px solid #E4E3EC;outline:none;
  transition:border-color .15s,box-shadow .15s;font-family:inherit;background:#fff}
.inp:focus{border-color:#3A2E8C;box-shadow:0 0 0 4px rgba(58,46,140,.12)}
.btn{border:none;border-radius:14px;font-weight:700;font-size:16px;cursor:pointer;font-family:inherit;
  transition:transform .12s,box-shadow .2s,opacity .2s}
.btn.primary{position:relative;overflow:hidden;width:100%;padding:16px 22px;font-size:17px;color:#fff;
  background:linear-gradient(135deg,#FF6F61,#FF9A5A);box-shadow:0 10px 24px rgba(255,111,97,.4)}
.btn.primary:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 14px 30px rgba(255,111,97,.5)}
.btn.primary:disabled{opacity:.55;cursor:not-allowed}
.btn.primary>span{position:relative;z-index:1}
.btn.primary::before{content:'';position:absolute;inset:0;z-index:0;border-radius:inherit;pointer-events:none;
  background:radial-gradient(150px circle at var(--mx,50%) var(--my,50%),rgba(255,255,255,.5),transparent 60%);
  opacity:0;transition:opacity .25s}
.btn.primary:hover::before{opacity:1}
.btn.primary::after{content:'';position:absolute;top:0;left:-130%;width:55%;height:100%;
  background:linear-gradient(120deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);animation:shine 3.6s ease-in-out infinite}
@keyframes shine{0%,60%{left:-130%}100%{left:140%}}
.btn.ghost{background:transparent;color:#3A2E8C;padding:4px 0}
.sent{line-height:1.5;color:#2C2B40}
.err{color:#E0483B;font-size:14px;margin:10px 0 0}

.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.chip{font-size:13px;font-weight:700;padding:7px 13px;border-radius:999px}
.chip.teal{background:rgba(79,195,181,.18);color:#1f7d72}
.chip.indigo{background:rgba(107,87,224,.16);color:#4b3fb0}
.chip.coral{background:rgba(255,111,97,.18);color:#c4453a}

/* collage */
.collage{position:relative;height:520px;perspective:1300px;
  transform:translate(calc(var(--px)*-14px),calc(var(--py)*-14px));transition:transform .25s ease-out}
.pc{position:absolute;width:176px;height:232px;cursor:pointer;animation:bob 7s ease-in-out infinite}
.pc-inner{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .65s cubic-bezier(.2,.8,.2,1)}
.pc.flipped .pc-inner{transform:rotateY(180deg)}
.pc:hover .pc-inner{transform:rotateY(180deg) scale(1.06)}
.pc:hover{z-index:9!important}
.pc-face{position:absolute;inset:0;border-radius:22px;overflow:hidden;border:4px solid #fff;
  box-shadow:0 24px 50px rgba(28,27,46,.28);backface-visibility:hidden;-webkit-backface-visibility:hidden}
.pc-face.back{transform:rotateY(180deg)}
.pc-face img{width:100%;height:100%;object-fit:cover;display:block;transition:opacity .3s}
.pc-face figcaption{position:absolute;left:0;right:0;bottom:0;padding:10px 12px;color:#fff;
  background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.72));display:flex;flex-direction:column;gap:4px}
.pc-name{font-weight:700;font-size:14px}
.pc-badge{position:absolute;top:8px;left:8px;z-index:2;background:rgba(255,255,255,.94);color:#1C1B2E;
  font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,.2);
  animation:stamp .55s cubic-bezier(.2,1.4,.4,1) both}
@keyframes stamp{0%{opacity:0;transform:scale(1.7) rotate(-9deg)}55%{opacity:1}100%{opacity:1;transform:scale(1) rotate(0)}}
.pc:hover .pc-face.back .pc-badge{animation:stamp .5s cubic-bezier(.2,1.4,.4,1)}
.c1{top:0;left:0;z-index:2;--r:-5deg}
.c2{top:18px;right:2%;z-index:3;--r:5deg}
.c3{bottom:0;left:8%;z-index:3;--r:4deg}
.c4{bottom:22px;right:4%;z-index:2;--r:-4deg}
@keyframes bob{0%,100%{transform:translateY(0) rotate(var(--r,0deg))}50%{transform:translateY(-14px) rotate(var(--r,0deg))}}
.spark{position:absolute;font-size:26px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.15));animation:bob 5s ease-in-out infinite}
.s1{top:8px;right:34%;animation-delay:-1s}.s2{bottom:30%;right:2%;font-size:20px;animation-delay:-3s}.s3{bottom:2px;left:30%;font-size:22px;animation-delay:-2s}

/* marquee */
.marquee{position:relative;z-index:2;text-align:center;padding-bottom:22px;overflow:hidden;
  -webkit-mask:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);
  mask:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.track{display:flex;gap:14px;width:max-content;animation:scroll 26s linear infinite;margin-bottom:10px}
.track img{width:52px;height:52px;border-radius:50%;object-fit:cover;border:3px solid #fff;box-shadow:0 6px 16px rgba(28,27,46,.16)}
@keyframes scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.marquee-label{font-size:13px;font-weight:700;color:#8a8898}

/* eyebrow heartbeat */
.eb-heart{display:inline-block;animation:beat 1.5s ease-in-out infinite}
@keyframes beat{0%,100%{transform:scale(1)}28%{transform:scale(1.28)}45%{transform:scale(1)}}

/* live trust ticker */
.ticker{position:fixed;left:18px;bottom:18px;z-index:6;display:flex;align-items:center;gap:10px;
  background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border:1px solid #ECEAF6;border-radius:999px;
  padding:9px 16px 9px 12px;box-shadow:0 12px 30px rgba(28,27,46,.16);max-width:min(86vw,330px);overflow:hidden}
.ticker-dot{width:9px;height:9px;border-radius:50%;background:#4FC3B5;flex:none;animation:ping 1.8s ease-out infinite}
@keyframes ping{0%{box-shadow:0 0 0 0 rgba(79,195,181,.55)}100%{box-shadow:0 0 0 11px rgba(79,195,181,0)}}
.ticker-text{font-size:13px;font-weight:700;color:#2C2B40;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  animation:tickin .5s ease both}
@keyframes tickin{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}

@keyframes rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}

@media (max-width:860px){
  .land-nav{padding:16px 20px 4px}
  .land-hero{grid-template-columns:1fr;gap:16px;padding:4px 20px 32px}
  .collage{order:-1;height:auto;margin:0 auto;perspective:1000px;transform:none;
    display:grid;grid-template-columns:repeat(2,150px);justify-content:center;gap:14px}
  .pc{position:relative;inset:auto;width:150px;height:200px;animation:none}
  .c1,.c2,.c3,.c4{--r:0deg}
  .title{font-size:clamp(31px,8.5vw,42px)}
  .sub{font-size:15px}
  .cta{max-width:none}
  .ticker{display:none}
}
@media (prefers-reduced-motion:reduce){
  .blob,.pc,.spark,.track,.rotor-word,.btn.primary::after,.copy,
  .pc-badge,.eb-heart,.ticker-dot,.ticker-text{animation:none!important}
  .pc-inner{transition:none!important}
  .land-bg,.collage{transform:none!important}
}
`;
