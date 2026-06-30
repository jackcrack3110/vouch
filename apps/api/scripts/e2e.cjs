/* eslint-disable */
// Real end-to-end test against the running API + live Supabase DB.
// Mints Supabase-style HS256 tokens for two fabricated users and drives the
// full flow the way the app does. DB writes (admin promote + cleanup) go
// through `prisma db execute` (schema engine), which connects reliably; the
// query-engine client is rejected by the transaction pooler from a fresh proc.
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { randomUUID } = require('crypto');
const { execSync } = require('child_process');
const jwt = require('jsonwebtoken');

console.log = (...a) => console.error(...a); // survive process.exit when piped

const BASE = 'http://localhost:3333/api/v1';
const SECRET = process.env.SUPABASE_JWT_SECRET;
const ROOT = path.resolve(__dirname, '../../..');

let pass = 0,
  fail = 0;
const ok = (name, cond, extra = '') => {
  console.log(`${cond ? '  PASS' : '  ** FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
  cond ? pass++ : fail++;
};

const mint = (sub) =>
  jwt.sign({ sub, role: 'authenticated', aud: 'authenticated' }, SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
  });

async function api(token, method, p, body) {
  const res = await fetch(`${BASE}${p}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status, body: json };
}

// raw SQL via the schema engine (uses DIRECT_URL — reliable for one-off writes)
function sql(stmt) {
  // pnpm --filter exec runs in the package dir, so --schema is relative to it
  execSync('pnpm --filter @vouch/database exec prisma db execute --schema prisma/schema.prisma --stdin', {
    cwd: ROOT,
    input: stmt,
    env: { ...process.env, DATABASE_URL: process.env.DIRECT_URL },
    stdio: ['pipe', 'ignore', 'pipe'],
  });
}

(async () => {
  if (!SECRET) throw new Error('SUPABASE_JWT_SECRET not loaded');
  const A = randomUUID();
  const B = randomUUID();
  const tA = mint(A);
  const tB = mint(B);
  console.log(`\nTest users: A=${A.slice(0, 8)} (Aanya)  B=${B.slice(0, 8)} (Rohan)\n`);

  try {
    console.log('— Auth + user sync —');
    const meA = await api(tA, 'GET', '/me');
    const meB = await api(tB, 'GET', '/me');
    ok('A authenticates & user row created', meA.status === 200, `status ${meA.status}`);
    ok('B authenticates & user row created', meB.status === 200, `status ${meB.status}`);

    sql(`UPDATE "users" SET role='ADMIN' WHERE id='${A}';`);
    console.log('  (promoted A to ADMIN)');

    console.log('\n— Profiles, age gate, prompts, photo —');
    const profA = await api(tA, 'PUT', '/me/profile', {
      displayName: 'Aanya',
      dob: '1996-05-01',
      gender: 'FEMALE',
      intent: 'DATING',
      city: 'Bangalore',
    });
    ok('A profile saved', profA.status === 200, `status ${profA.status}`);
    const badAge = await api(tB, 'PUT', '/me/profile', {
      displayName: 'TooYoung',
      dob: '2010-01-01',
      gender: 'MALE',
      intent: 'DATING',
    });
    ok('Under-21 DOB rejected (400)', badAge.status === 400, `status ${badAge.status}`);

    await api(tB, 'PUT', '/me/profile', {
      displayName: 'Rohan',
      dob: '1994-03-10',
      gender: 'MALE',
      intent: 'DATING',
      city: 'Bangalore',
    });
    await api(tA, 'PUT', '/me/preferences', { ageMin: 25, ageMax: 38, distanceKm: 100, genderPref: 'MALE' });
    await api(tB, 'PUT', '/me/preferences', { ageMin: 25, ageMax: 38, distanceKm: 100, genderPref: 'FEMALE' });
    await api(tA, 'PUT', '/me/prompts', {
      prompts: [{ promptKey: 'ideal_sunday', answer: 'Coffee, books, a long walk', position: 0 }],
    });
    await api(tB, 'PUT', '/me/prompts', {
      prompts: [{ promptKey: 'green_flag', answer: 'Replies with intent', position: 0 }],
    });
    await api(tA, 'POST', '/me/photos', { url: 'https://example.com/a.jpg', position: 0 });
    await api(tB, 'POST', '/me/photos', { url: 'https://example.com/b.jpg', position: 0 });
    const meA2 = await api(tA, 'GET', '/me');
    ok('A profile marked complete', meA2.body && meA2.body.profileComplete === true);
    ok('A defaults to non-premium', meA2.body && meA2.body.premium === false);

    console.log('\n— L2 gate blocks discovery before verification —');
    const discBefore = await api(tA, 'GET', '/discover');
    ok('Discovery blocked at L1 (403)', discBefore.status === 403, `status ${discBefore.status}`);

    console.log('\n— Selfie verification + admin approval —');
    await api(tA, 'POST', '/verify/selfie', { key: `selfies/${A}/s.jpg` });
    await api(tB, 'POST', '/verify/selfie', { key: `selfies/${B}/s.jpg` });
    const queue = await api(tA, 'GET', '/admin/verifications');
    ok('Admin sees pending verifications', Array.isArray(queue.body) && queue.body.length >= 2,
      `count ${queue.body && queue.body.length}`);
    const nonAdmin = await api(tB, 'GET', '/admin/verifications');
    ok('Non-admin blocked from admin queue (403)', nonAdmin.status === 403, `status ${nonAdmin.status}`);
    for (const v of queue.body || []) {
      await api(tA, 'POST', `/admin/verifications/${v.id}/decide`, { decision: 'approve' });
    }
    const statusA = await api(tA, 'GET', '/verify/status');
    ok('A upgraded to L2 after approval', statusA.body && statusA.body.highestVerification === 'L2_SELFIE');

    console.log('\n— Discovery (filtered, mutual) —');
    const discA = await api(tA, 'GET', '/discover');
    const discB = await api(tB, 'GET', '/discover');
    ok('A sees B in discovery', Array.isArray(discA.body) && discA.body.some((c) => c.id === B));
    ok('B sees A in discovery', Array.isArray(discB.body) && discB.body.some((c) => c.id === A));

    console.log('\n— Swipes + mutual match —');
    const s1 = await api(tA, 'POST', '/swipes', { targetId: B, action: 'LIKE' });
    ok('A likes B → not yet matched', s1.body && s1.body.matched === false);
    const s2 = await api(tB, 'POST', '/swipes', { targetId: A, action: 'LIKE' });
    ok('B likes A → MATCH created', s2.body && s2.body.matched === true && !!s2.body.matchId);
    const matchId = s2.body && s2.body.matchId;
    const matchesA = await api(tA, 'GET', '/matches');
    ok('Match appears in A’s list', Array.isArray(matchesA.body) && matchesA.body.some((m) => m.matchId === matchId));

    console.log('\n— Opener rule (dating = women-first) —');
    const bOpen = await api(tB, 'POST', `/matches/${matchId}/messages`, { body: 'hi' });
    ok('Male blocked from opening (403)', bOpen.status === 403, `status ${bOpen.status}`);
    const aOpen = await api(tA, 'POST', `/matches/${matchId}/messages`, { body: 'Hey Rohan!' });
    ok('Female opens the chat', aOpen.status === 201 || aOpen.status === 200, `status ${aOpen.status}`);
    const bReply = await api(tB, 'POST', `/matches/${matchId}/messages`, { body: 'Hi Aanya!' });
    ok('Male can reply once active', bReply.status === 201 || bReply.status === 200, `status ${bReply.status}`);
    const hist = await api(tA, 'GET', `/matches/${matchId}/messages`);
    ok('Both messages persisted', hist.body && hist.body.messages && hist.body.messages.length === 2,
      `count ${hist.body && hist.body.messages && hist.body.messages.length}`);

    console.log('\n— Reputation eligibility —');
    const rep = await api(tA, 'GET', `/matches/${matchId}/reputation`);
    ok('Reputation gated until Tier 1 (tier NONE)', rep.body && rep.body.tier === 'NONE');
    ok('Counterpart name exposed for review UI', rep.body && rep.body.counterpart && rep.body.counterpart.name === 'Rohan');
  } catch (e) {
    console.log('  ** ERROR', e.message);
    fail++;
  } finally {
    try {
      sql(`DELETE FROM "users" WHERE id IN ('${A}','${B}');`);
      console.log('\n(cleaned up test users)');
    } catch (e) {
      console.log('\n(cleanup failed:', e.message, ')');
    }
  }

  console.log(`\n===== RESULT: ${pass} passed, ${fail} failed =====\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error('E2E crashed:', e);
  process.exit(1);
});
