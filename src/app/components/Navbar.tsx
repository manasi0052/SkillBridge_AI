'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Home, Briefcase, MessageSquare, Bell, User, Moon, Sun, LogOut, ChevronDown } from 'lucide-react';
import './Navbar.css';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const [theme, setTheme] = useState('light');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { user, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const localTheme = localStorage.getItem('theme');
    if (localTheme) {
      setTheme(localTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const handleSignOut = async () => {
    await signOut();
    setDropdownOpen(false);
    router.push('/');
  };

  return (
    <nav className="navbar">
      <div className="container w-full flex items-center justify-between">
        <Link href="/" className="logo-link">
          <span className="logo-text">SkillBridge AI</span>
        </Link>

        {/* Search — only show when logged in */}
        {user && (
          <div className="search-bar hidden-mobile">
            <input type="text" placeholder="Search skills, people, jobs..." className="search-input" />
          </div>
        )}

        <ul className="nav-links flex items-center gap-2">
          {user ? (
            /* ── Logged-in nav ── */
            <>
              <li>
                <Link href="/" className="nav-item">
                  <Home size={20} /><span>Home</span>
                </Link>
              </li>
              <li>
                <Link href="/opportunities" className="nav-item">
                  <Briefcase size={20} /><span>Jobs</span>
                </Link>
              </li>
              <li>
                <Link href="/messages" className="nav-item">
                  <MessageSquare size={20} /><span>Messaging</span>
                </Link>
              </li>
              <li>
                <Link href="/notifications" className="nav-item">
                  <Bell size={20} /><span>Notifications</span>
                </Link>
              </li>

              {/* User dropdown */}
              <li className="user-menu-wrapper">
                <button className="user-menu-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
                  <img
                    src={user.photoURL || `https://i.pravatar.cc/40?u=${user.uid}`}
                    alt="avatar"
                    className="user-avatar"
                  />
                  <span className="hidden-mobile">{user.displayName?.split(' ')[0] || 'Me'}</span>
                  <ChevronDown size={14} />
                </button>
                {dropdownOpen && (
                  <div className="user-dropdown">
                    <Link href="/profile" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                      <User size={16} /> View Profile
                    </Link>
                    <hr className="dropdown-divider" />
                    <button className="dropdown-item text-error" onClick={handleSignOut}>
                      <LogOut size={16} /> Sign Out
                    </button>
                  </div>
                )}
              </li>
            </>
          ) : (
            /* ── Guest nav ── */
            <>
              <li>
                <Link href="/login" className="btn-nav-signin">Sign in</Link>
              </li>
              <li>
                <Link href="/login?mode=register" className="btn-nav-join">Join now</Link>
              </li>
            </>
          )}

          {/* Theme toggle — always visible */}
          <li>
            <button onClick={toggleTheme} className="theme-toggle" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
