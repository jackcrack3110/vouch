import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Gender, Intent } from '@vouch/shared';
import { api } from './api';

export interface Me {
  id: string;
  role: string;
  status: string;
  highestVerification: string;
  profile: ProfileData | null;
  preference: PreferencesData | null;
  profileComplete: boolean;
  premium: boolean;
  _count: { photos: number; prompts: number };
}

export interface ProfileData {
  displayName: string;
  dob: string;
  gender: Gender;
  intent: Intent;
  bio: string | null;
  religion: string | null;
  community: string | null;
  languages: string[];
  city: string | null;
  heightCm: number | null;
}

export interface PreferencesData {
  ageMin: number;
  ageMax: number;
  distanceKm: number;
  genderPref: Gender;
}

export interface UpsertProfileInput {
  displayName: string;
  dob: string;
  gender: Gender;
  intent: Intent;
  bio?: string;
  religion?: string;
  community?: string;
  languages?: string[];
  city?: string;
  heightCm?: number;
}

export interface PromptInput {
  promptKey: string;
  answer: string;
  position: number;
}

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/me') });
}

export function useUpsertProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertProfileInput) =>
      api('/me/profile', { method: 'PUT', body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  });
}

export function useUpsertPreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PreferencesData) =>
      api('/me/preferences', { method: 'PUT', body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  });
}

export function useReplacePrompts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (prompts: PromptInput[]) =>
      api('/me/prompts', { method: 'PUT', body: JSON.stringify({ prompts }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  });
}

// ---- Sprint 2: photos, verification, discovery, swipes, admin ----

export interface Photo {
  id: string;
  url: string;
  position: number;
}

export function usePhotos() {
  return useQuery({ queryKey: ['photos'], queryFn: () => api<Photo[]>('/me/photos') });
}

export function useAddPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { url: string; position: number }) =>
      api('/me/photos', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['photos'] });
      qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
}

export interface VerifyStatus {
  highestVerification: string;
  l2: { status: string; reason: string | null } | null;
}

export function useVerifyStatus() {
  return useQuery({ queryKey: ['verify'], queryFn: () => api<VerifyStatus>('/verify/status') });
}

export function useSubmitSelfie() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) =>
      api('/verify/selfie', { method: 'POST', body: JSON.stringify({ key }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['verify'] }),
  });
}

export interface Candidate {
  id: string;
  displayName: string;
  city: string | null;
  bio: string | null;
  intent: string | null;
  verified: boolean;
  photos: string[];
  prompts: { promptKey: string; answer: string }[];
  trust: { displayState: string; badges: string[] };
}

export function useDiscover() {
  return useQuery({ queryKey: ['discover'], queryFn: () => api<Candidate[]>('/discover') });
}

export function useSwipe() {
  return useMutation({
    mutationFn: (input: { targetId: string; action: 'LIKE' | 'PASS' }) =>
      api<{ matched: boolean; matchId?: string }>('/swipes', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  });
}

export interface PendingVerification {
  id: string;
  userId: string;
  displayName: string | null;
  createdAt: string;
  selfieUrl: string | null;
}

export function usePendingVerifications() {
  return useQuery({
    queryKey: ['admin', 'verifications'],
    queryFn: () => api<PendingVerification[]>('/admin/verifications'),
  });
}

export function useDecideVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; decision: 'approve' | 'reject'; reason?: string }) =>
      api(`/admin/verifications/${input.id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: input.decision, reason: input.reason }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'verifications'] }),
  });
}

// ---- Sprint 3: matches + chat ----

export interface MatchListItem {
  matchId: string;
  status: string;
  openerRule: string;
  expiresAt: string;
  counterpart: { id: string; displayName: string; photo: string | null };
  canOpen: boolean;
  lastMessage: { body: string; fromMe: boolean } | null;
}

export function useMatches() {
  return useQuery({ queryKey: ['matches'], queryFn: () => api<MatchListItem[]>('/matches') });
}

export interface ChatMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface ChatHistory {
  matchId: string;
  meId: string;
  counterpartName: string;
  status: string;
  openerRule: string;
  canSend: boolean;
  hint: string | null;
  messages: ChatMessage[];
}

export function useChatHistory(matchId: string) {
  return useQuery({
    queryKey: ['chat', matchId],
    queryFn: () => api<ChatHistory>(`/matches/${matchId}/messages`),
  });
}

export function useSendMessage(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      api<ChatMessage>(`/matches/${matchId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chat', matchId] });
      qc.invalidateQueries({ queryKey: ['matches'] });
    },
  });
}

// ---- Sprint 4: reputation / trust ----

export interface MyTrust {
  displayState: string;
  badges: string[];
  score: number | null;
  confidence: number;
}

export function useMyTrust() {
  return useQuery({
    queryKey: ['reputation', 'me'],
    queryFn: () => api<MyTrust>('/reputation/me'),
  });
}

export interface EligibleSignal {
  key: string;
  label: string;
  polarity: 'POSITIVE' | 'NEGATIVE';
}

export interface ReputationEligible {
  tier: string;
  windowOpen: boolean;
  alreadySubmitted: boolean;
  canReview: boolean;
  metDeclared: boolean;
  eligibleSignals: EligibleSignal[];
  counterpart: { id: string; name: string; trust: { displayState: string; badges: string[] } };
}

export function useReputationEligible(matchId: string) {
  return useQuery({
    queryKey: ['reputation', matchId],
    queryFn: () => api<ReputationEligible>(`/matches/${matchId}/reputation`),
  });
}

export function useSubmitReputation(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (signals: string[]) =>
      api(`/matches/${matchId}/reputation`, {
        method: 'POST',
        body: JSON.stringify({ signals }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reputation', matchId] }),
  });
}

export function useDeclareMet(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`/matches/${matchId}/met`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reputation', matchId] }),
  });
}

// ---- Sprint 5: safety, payments, privacy ----

export function useReportUser() {
  return useMutation({
    mutationFn: (input: { subjectId: string; category: string; contextRef?: string }) =>
      api('/reports', { method: 'POST', body: JSON.stringify(input) }),
  });
}

export function useBlockUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (blockedId: string) =>
      api('/blocks', { method: 'POST', body: JSON.stringify({ blockedId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['matches'] }),
  });
}

export interface SubscriptionStatus {
  plan: string;
  status: string;
  currentPeriodEnd: string | null;
  isPremium: boolean;
}

export function useSubscription() {
  return useQuery({
    queryKey: ['subscription'],
    queryFn: () => api<SubscriptionStatus>('/subscriptions'),
  });
}

export function useCheckout() {
  return useMutation({
    mutationFn: () =>
      api<{ subscriptionId: string; shortUrl: string | null; keyId?: string }>(
        '/subscriptions/checkout',
        { method: 'POST' },
      ),
  });
}

export interface LikedByResponse {
  count: number;
  locked: boolean;
  profiles: { id: string; displayName: string; city: string | null; photo: string | null }[];
}

export function useWhoLikedMe() {
  return useQuery({
    queryKey: ['likes', 'received'],
    queryFn: () => api<LikedByResponse>('/likes/received'),
  });
}

export interface ModerationCase {
  id: string;
  severity: number;
  state: string;
  source: string;
  subject: { id: string; status: string; profile: { displayName: string } | null };
  reports: { category: string; createdAt: string }[];
}

export function useModerationCases() {
  return useQuery({
    queryKey: ['admin', 'cases'],
    queryFn: () => api<ModerationCase[]>('/admin/cases'),
  });
}

export function useActOnCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; action: string; justification: string }) =>
      api(`/admin/cases/${input.id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action: input.action, justification: input.justification }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'cases'] }),
  });
}

export function useExportData() {
  return useMutation({ mutationFn: () => api<unknown>('/privacy/export') });
}

export function useDeleteAccount() {
  return useMutation({ mutationFn: () => api('/privacy/delete', { method: 'POST' }) });
}
