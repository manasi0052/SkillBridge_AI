'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, Briefcase, Users, Zap, ArrowRight, Star } from 'lucide-react';
import './LandingPage.css';

export default function LandingPage() {
  return (
    <div className="landing">

      {/* ── Hero Section ── */}
      <section className="hero">
        <div className="hero-bg-blur"></div>
        <div className="hero-content">
          <div className="hero-badge animate-fade-in">
            <Sparkles size={14} />
            <span>AI-Powered Student Networking</span>
          </div>

          <h1 className="hero-title animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Launch your career with
            <span className="hero-gradient"> SkillBridge AI</span>
          </h1>

          <p className="hero-subtitle animate-fade-in" style={{ animationDelay: '0.2s' }}>
            The professional network built for college students and early-career professionals.
            Showcase your skills, connect with peers, find internships, and get AI-powered career guidance.
          </p>

          <div className="hero-cta animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <Link href="/login?mode=register" className="btn-hero-primary">
              Join for free <ArrowRight size={18} />
            </Link>
            <Link href="/login" className="btn-hero-secondary">
              Sign in
            </Link>
          </div>

          <div className="hero-social-proof animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <div className="avatars-stack">
              <img src="https://i.pravatar.cc/40?img=11" alt="user" />
              <img src="https://i.pravatar.cc/40?img=47" alt="user" />
              <img src="https://i.pravatar.cc/40?img=68" alt="user" />
              <img src="https://i.pravatar.cc/40?img=33" alt="user" />
              <img src="https://i.pravatar.cc/40?img=12" alt="user" />
            </div>
            <p><strong>10,000+</strong> students already connected</p>
          </div>
        </div>

        <div className="hero-visual animate-fade-in" style={{ animationDelay: '0.2s' }}>
          {/* Floating profile card */}
          <div className="floating-card card-profile">
            <img src="https://i.pravatar.cc/60?img=47" alt="user" className="float-avatar" />
            <div>
              <p className="float-name">Emily Chen</p>
              <p className="float-title">SWE Intern @ Google</p>
            </div>
            <span className="float-badge connect">Connect</span>
          </div>

          {/* Floating job card */}
          <div className="floating-card card-job">
            <Briefcase size={20} color="var(--primary-color)" />
            <div>
              <p className="float-name">Frontend Intern</p>
              <p className="float-title">TechCorp • Remote • $40/hr</p>
            </div>
            <span className="float-badge apply">Apply</span>
          </div>

          {/* Floating AI card */}
          <div className="floating-card card-ai">
            <Sparkles size={20} color="#e7a33e" />
            <div>
              <p className="float-name">AI Resume Feedback</p>
              <p className="float-title">Add metrics to increase impact by 40%</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section className="features">
        <div className="container">
          <h2 className="section-title">Everything you need to launch your career</h2>
          <p className="section-subtitle">Built specifically for students navigating the early stages of their professional journey</p>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon" style={{ background: 'linear-gradient(135deg, #0a66c2, #70b5f9)' }}>
                <Users size={24} color="white" />
              </div>
              <h3>Student Network</h3>
              <p>Connect with peers, alumni, and mentors from top universities. Build relationships that matter.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon" style={{ background: 'linear-gradient(135deg, #e7a33e, #d86923)' }}>
                <Sparkles size={24} color="white" />
              </div>
              <h3>AI Career Coach</h3>
              <p>Get instant resume feedback, skill gap analysis, and personalized career advice powered by Gemini AI.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon" style={{ background: 'linear-gradient(135deg, #057642, #0a9654)' }}>
                <Briefcase size={24} color="white" />
              </div>
              <h3>Opportunities Board</h3>
              <p>Discover curated internships and freelance projects matched to your skills and interests.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon" style={{ background: 'linear-gradient(135deg, #9333ea, #c026d3)' }}>
                <Zap size={24} color="white" />
              </div>
              <h3>Real-time Feed</h3>
              <p>Share projects, celebrate wins, and stay updated with your network — all in real time.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="testimonials">
        <div className="container">
          <h2 className="section-title">Loved by students everywhere</h2>
          <div className="testimonials-grid">
            {[
              { name: 'Alex Johnson', role: 'CS Student, MIT', img: 11, text: 'The AI resume analyzer helped me land my first internship at a FAANG company. The feedback was incredibly specific and actionable.' },
              { name: 'Sarah Lee', role: 'Design Student, RISD', img: 68, text: 'I connected with a startup founder through SkillBridge and got a paid freelance project within a week. This platform is incredible!' },
              { name: 'Marcus Williams', role: 'Data Science, Stanford', img: 33, text: 'The skill gap analysis told me exactly what to learn to become job-ready. I went from 0 interviews to 5 offers in 3 months.' },
            ].map((t) => (
              <div key={t.name} className="testimonial-card">
                <div className="stars">
                  {[...Array(5)].map((_, i) => <Star key={i} size={14} fill="#e7a33e" color="#e7a33e" />)}
                </div>
                <p className="testimonial-text">"{t.text}"</p>
                <div className="testimonial-author">
                  <img src={`https://i.pravatar.cc/40?img=${t.img}`} alt={t.name} />
                  <div>
                    <p className="t-name">{t.name}</p>
                    <p className="t-role">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="final-cta">
        <div className="container">
          <div className="cta-box">
            <h2>Ready to bridge the gap?</h2>
            <p>Join thousands of students building their professional future today.</p>
            <Link href="/login?mode=register" className="btn-hero-primary">
              Get started — it's free <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="landing-footer">
        <p>SkillBridge AI © 2026 · <Link href="/login">Sign In</Link> · Privacy · Terms</p>
      </footer>

    </div>
  );
}
