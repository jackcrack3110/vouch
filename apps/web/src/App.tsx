import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './auth/AuthProvider';
import { useMe } from './lib/hooks';
import { Screen } from './components/ui';
import { AppShell } from './components/AppShell';
import { PhoneAuthPage } from './pages/PhoneAuthPage';
import { ProfilePage } from './pages/onboarding/ProfilePage';
import { PhotosPage } from './pages/onboarding/PhotosPage';
import { PromptsPage } from './pages/onboarding/PromptsPage';
import { PreferencesPage } from './pages/onboarding/PreferencesPage';
import { VerifyPage } from './pages/VerifyPage';
import { DiscoveryPage } from './pages/DiscoveryPage';
import { MatchesPage } from './pages/MatchesPage';
import { ChatPage } from './pages/ChatPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { AdminVerificationsPage } from './pages/AdminVerificationsPage';
import { AdminCasesPage } from './pages/AdminCasesPage';
import { ReportPage } from './pages/ReportPage';
import { UpgradePage } from './pages/UpgradePage';
import { LikesPage } from './pages/LikesPage';
import { SettingsPage } from './pages/SettingsPage';
import { HomePage } from './pages/HomePage';

function Splash() {
  return <Screen subtitle="Loading…" />;
}

/** Requires an authenticated Supabase session. */
function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <Splash />;
  if (!session) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

/** Requires a completed profile (else routes back into onboarding). */
function RequireComplete({ children }: { children: ReactNode }) {
  const { data: me, isLoading } = useMe();
  if (isLoading) return <Splash />;
  if (!me?.profileComplete) return <Navigate to="/onboarding/profile" replace />;
  return <>{children}</>;
}

function IndexRedirect() {
  const { session, loading } = useAuth();
  if (loading) return <Splash />;
  return <Navigate to={session ? '/app' : '/auth'} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<IndexRedirect />} />
      <Route path="/auth" element={<PhoneAuthPage />} />
      <Route
        path="/onboarding/profile"
        element={
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        }
      />
      <Route
        path="/onboarding/photos"
        element={
          <RequireAuth>
            <PhotosPage />
          </RequireAuth>
        }
      />
      <Route
        path="/onboarding/prompts"
        element={
          <RequireAuth>
            <PromptsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/onboarding/preferences"
        element={
          <RequireAuth>
            <PreferencesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/verify"
        element={
          <RequireAuth>
            <RequireComplete>
              <VerifyPage />
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app"
        element={
          <RequireAuth>
            <RequireComplete>
              <AppShell>
                <HomePage />
              </AppShell>
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app/discover"
        element={
          <RequireAuth>
            <RequireComplete>
              <AppShell>
                <DiscoveryPage />
              </AppShell>
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app/matches"
        element={
          <RequireAuth>
            <RequireComplete>
              <AppShell>
                <MatchesPage />
              </AppShell>
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app/matches/:id"
        element={
          <RequireAuth>
            <RequireComplete>
              <ChatPage />
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app/matches/:id/feedback"
        element={
          <RequireAuth>
            <RequireComplete>
              <FeedbackPage />
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app/likes"
        element={
          <RequireAuth>
            <RequireComplete>
              <AppShell>
                <LikesPage />
              </AppShell>
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app/upgrade"
        element={
          <RequireAuth>
            <RequireComplete>
              <UpgradePage />
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/app/settings"
        element={
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/app/report/:userId"
        element={
          <RequireAuth>
            <RequireComplete>
              <ReportPage />
            </RequireComplete>
          </RequireAuth>
        }
      />
      <Route
        path="/admin/verifications"
        element={
          <RequireAuth>
            <AdminVerificationsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin/cases"
        element={
          <RequireAuth>
            <AdminCasesPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
