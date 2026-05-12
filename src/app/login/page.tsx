'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import './login.css';
import { Mail, Lock, User as UserIcon, Building, Briefcase, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function Login() {
  const searchParams = useSearchParams();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [name, setName]         = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const { user, signInWithGoogle, signInWithEmail, registerWithEmail } = useAuth();
  const router = useRouter();

  // Pre-select register if ?mode=register is in the URL
  useEffect(() => {
    if (searchParams.get('mode') === 'register') {
      setIsRegister(true);
    }
  }, [searchParams]);

  // Redirect if already logged in
  useEffect(() => {
    if (user) router.push('/');
  }, [user, router]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await registerWithEmail(email, password, name);
      } else {
        await signInWithEmail(email, password);
      }
      router.push('/');        // redirect to feed on success
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    try {
      await signInWithGoogle();
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-split">
        {/* Left branding panel */}
        <div className="auth-brand">
          <div className="brand-overlay">
            <h1 className="brand-title">SkillBridge AI</h1>
            <p className="brand-subtitle">
              Your career journey starts here. Connect with professionals, find opportunities,
              and let AI guide your path to success.
            </p>
            <div className="brand-features">
              <div className="feature"><Briefcase size={24} /><span>Discover Internships & Jobs</span></div>
              <div className="feature"><UserIcon size={24} /><span>Build your professional network</span></div>
              <div className="feature"><Building size={24} /><span>AI-Powered Resume & Skill Analysis</span></div>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="auth-form-wrapper">
          <div className="auth-form-container">
            <div className="auth-header">
              <h2>{isRegister ? 'Create an account' : 'Welcome back'}</h2>
              <p>{isRegister ? 'Join the ultimate student professional network' : 'Log in to continue your journey'}</p>
            </div>

            {/* Error message */}
            {error && (
              <div className="auth-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">
              {isRegister && (
                <div className="input-group">
                  <UserIcon className="input-icon" size={20} />
                  <input
                    type="text"
                    placeholder="Full Name"
                    className="input-field-auth"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="input-group">
                <Mail className="input-icon" size={20} />
                <input
                  type="email"
                  placeholder="Email Address"
                  className="input-field-auth"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <Lock className="input-icon" size={20} />
                <input
                  type="password"
                  placeholder="Password (min 6 characters)"
                  className="input-field-auth"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                className="btn-primary w-full mt-4 auth-submit"
                disabled={loading}
              >
                {loading ? 'Please wait...' : (isRegister ? 'Sign Up' : 'Sign In')}
              </button>
            </form>

            <div className="auth-divider"><span>or continue with</span></div>

            <button className="btn-google" onClick={handleGoogle} type="button">
              <img
                src="https://www.svgrepo.com/show/475656/google-color.svg"
                alt="Google"
                className="google-icon"
              />
              Continue with Google
            </button>

            <div className="auth-switch">
              <p>
                {isRegister ? 'Already have an account?' : "Don't have an account?"}
                <button className="switch-btn" onClick={() => { setIsRegister(!isRegister); setError(''); }}>
                  {isRegister ? 'Sign in' : 'Join now'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
