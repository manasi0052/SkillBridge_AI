'use client';

/**
 * Root page — shows landing page for guests, feed for logged-in users
 */
import { useAuth } from '@/context/AuthContext';
import Feed from '@/app/components/Feed';
import LandingPage from '@/app/components/LandingPage';

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">SkillBridge AI</div>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  // Logged in → feed, logged out → landing page
  return user ? <Feed /> : <LandingPage />;
}
