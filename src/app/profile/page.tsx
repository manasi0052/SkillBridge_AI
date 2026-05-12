'use client';

/**
 * Profile Page
 * - Shows real Firebase Auth user data (photo, name, email)
 * - Inline editable bio, headline, GitHub & LinkedIn links stored in localStorage
 *   (swap localStorage for Firestore when you want persistence across devices)
 * - AI Resume Analyzer with simulated Gemini feedback
 */
import { useState, useEffect, useRef } from 'react';
import {
  Edit2, Camera, MapPin, Briefcase, GraduationCap,
  Code, Link, ExternalLink, Sparkles, Check, X, Loader2, Trash2, MessageCircle, ThumbsUp, Share2, Send, MoreHorizontal
} from 'lucide-react';
import './profile.css';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, onSnapshot, deleteDoc, doc, updateDoc, setDoc, arrayRemove, arrayUnion, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Post } from '@/app/components/Feed';

// Keys used to persist profile edits in localStorage
const LS_KEY = 'sb_profile';

interface ProfileData {
  firstName: string;
  lastName: string;
  additionalName: string;
  pronouns: string;
  headline: string;
  position: string;
  industry: string;
  school: string;
  country: string;
  postalCode: string;
  city: string;
  phone: string;
  address: string;
  birthday: string;
  bio: string;
  github: string;
  linkedin: string;
}

const DEFAULT_PROFILE: ProfileData = {
  firstName: '',
  lastName: '',
  additionalName: '',
  pronouns: '',
  headline: 'Student & Aspiring Developer',
  position: '',
  industry: '',
  school: '',
  country: '',
  postalCode: '',
  city: '',
  phone: '',
  address: '',
  birthday: '',
  bio: 'I am passionate about building products that make a difference. Currently looking for internship opportunities.',
  github: '',
  linkedin: '',
};

export default function Profile() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('about');
  const [isUploading, setIsUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);
  useEffect(() => { editingRef.current = editing; }, [editing]);

  // Profile editable fields — loaded from localStorage
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [draft, setDraft] = useState<ProfileData>(DEFAULT_PROFILE);

  // User's posts
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentTexts, setCommentTexts] = useState<Record<string, string>>({});
  const [openOptionsMenu, setOpenOptionsMenu] = useState<string | null>(null);
  const [following, setFollowing] = useState<string[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [showConnections, setShowConnections] = useState(false);

  // Load profile data & following list from Firestore
  useEffect(() => {
    if (!db || !user?.uid) return;
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setFollowing(data.following || []);
        
        // Load profile if exists
        if (data.profile) {
          const loadedProfile = { ...DEFAULT_PROFILE, ...data.profile };
          setProfile(loadedProfile);
          if (!editingRef.current) {
            setDraft(loadedProfile);
          }
        }
      }
    });
    return unsubscribe;
  }, [user]);

  // Fetch all users to map connection IDs to names/pics
  useEffect(() => {
    if (!db) return;
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      setAllUsers(snapshot.docs.map(d => d.data()));
    });
    return unsubscribe;
  }, []);

  // Fetch user's posts
  useEffect(() => {
    if (!db || !user?.uid) return;
    const q = query(
      collection(db, 'posts'),
      where('authorId', '==', user.uid)
    );
    // Note: requires composite index in Firestore for where + orderBy. We sort client-side for simplicity here.
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let fetched: Post[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Post, 'id'>),
      }));
      fetched.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setUserPosts(fetched);
    });
    return unsubscribe;
  }, [user]);

  const handleDeletePost = async (postId: string) => {
    if (!db || !confirm('Are you sure you want to delete this post?')) return;
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (err) {
      console.error('Error deleting post:', err);
    }
  };

  const handleLike = async (post: Post) => {
    if (!db || !user) return;
    const postRef = doc(db, 'posts', post.id);
    const hasLiked = post.likedBy?.includes(user.uid);
    if (hasLiked) {
      await updateDoc(postRef, { likedBy: arrayRemove(user.uid) });
    } else {
      await updateDoc(postRef, { likedBy: arrayUnion(user.uid) });
    }
  };

  const handleComment = async (post: Post) => {
    const text = commentTexts[post.id];
    if (!text?.trim() || !db || !user) return;
    const postRef = doc(db, 'posts', post.id);
    const newComment = {
      id: Date.now().toString(),
      authorName: user.displayName || 'Anonymous',
      authorPic: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email || 'A')}&background=0a66c2&color=fff`,
      text: text.trim(),
      createdAt: Date.now()
    };
    const { increment } = await import('firebase/firestore');
    await updateDoc(postRef, {
      commentsList: arrayUnion(newComment),
      comments: increment(1)
    });
    setCommentTexts({ ...commentTexts, [post.id]: '' });
  };

  const startEdit = () => {
    // Merge existing displayName into draft if first/last name are empty
    const names = (user?.displayName || user?.email?.split('@')[0] || 'First Last').split(' ');
    setDraft({ 
      ...profile,
      firstName: profile.firstName || names[0] || '',
      lastName: profile.lastName || names.slice(1).join(' ') || ''
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    try {
      if (db && user?.uid) {
        await setDoc(doc(db, 'users', user.uid), { profile: draft }, { merge: true });
      }
      setProfile({ ...draft });
      setEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Failed to save profile. Please try again.');
    }
  };

  const cancelEdit = () => {
    setDraft({ ...profile });
    setEditing(false);
  };

  const handleResumeUpload = () => {
    setIsUploading(true);
    setTimeout(() => setIsUploading(false), 2500);
  };

  // Derived display name — use Firebase displayName, fall back to email prefix
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Your Name';
  const avatarUrl = user?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=0a66c2&color=fff&size=150`;
  const profileSlug = displayName.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="container profile-layout">
      <main className="profile-main">

        {/* ── Profile Header Card ── */}
        <div className="card profile-header-card">
          <div className="profile-cover">
            <button className="edit-cover-btn" title="Change cover"><Camera size={16} /></button>
          </div>

          <div className="profile-header-content">
            {/* Avatar */}
            <div className="profile-avatar-wrapper">
              <img src={avatarUrl} alt={displayName} className="profile-avatar-large" />
              <button className="edit-avatar-btn" title="Change photo"><Camera size={16} /></button>
            </div>

            {/* Edit button */}
            <button className="edit-profile-btn" onClick={startEdit} title="Edit profile">
              <Edit2 size={16} />
            </button>

            {/* Name & Headline */}
            <div className="profile-header-info">
              <div className="info-primary">
                <h1>
                  {profile.firstName || displayName.split(' ')[0]} {profile.lastName || displayName.split(' ').slice(1).join(' ')}
                  {profile.pronouns && <span style={{ fontSize: 16, color: 'var(--text-secondary)', fontWeight: 400, marginLeft: 8 }}>({profile.pronouns})</span>}
                </h1>

                <p className="headline" style={{ marginTop: 4, fontSize: 16 }}>{profile.headline}</p>

                <div className="location-connections" style={{ marginTop: 8, color: 'var(--text-secondary)', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  {(profile.city || profile.country) && (
                    <span className="location">{[profile.city, profile.country].filter(Boolean).join(', ')}</span>
                  )}
                  {(profile.city || profile.country) && <span className="bullet">•</span>}
                  <span 
                    className="connections" 
                    style={{ cursor: 'pointer', color: 'var(--primary-color)', fontWeight: 600 }}
                    onClick={() => setShowConnections(true)}
                  >
                    {following.length} connections
                  </span>
                </div>
              </div>

              <div className="info-secondary" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-end', textAlign: 'right' }}>
                {profile.school && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14 }}>
                    <GraduationCap size={20} />
                    <span>{profile.school}</span>
                  </div>
                )}
                {profile.position && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14 }}>
                    <Briefcase size={20} />
                    <span>{profile.position} {profile.industry && `· ${profile.industry}`}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="profile-actions">
              <button className="btn-primary">Open to work</button>
              <button className="btn-secondary" onClick={startEdit}>
                <Edit2 size={14} /> Edit profile
              </button>
            </div>
          </div>
        </div>

        {/* ── AI Resume Analyzer ── */}
        <div className="card ai-resume-card animate-fade-in">
          <div className="ai-header">
            <h3><Sparkles size={18} color="#e7a33e" /> AI Resume Analyzer</h3>
            <span className="beta-tag">BETA</span>
          </div>
          <p className="ai-desc">Upload your latest resume to get instant feedback and skill gap analysis.</p>

          <div className="upload-zone">
            {isUploading ? (
              <div className="uploading-state">
                <Loader2 size={24} className="spin-loader" />
                <p>Analyzing resume with Gemini AI...</p>
              </div>
            ) : (
              <>
                <button className="btn-secondary" onClick={handleResumeUpload}>Upload PDF / DOCX</button>
                <span className="upload-hint">Max 5 MB</span>
              </>
            )}
          </div>

          {!isUploading && (
            <div className="ai-feedback">
              <h4>Sample Analysis (Full Stack Role)</h4>
              <ul>
                <li><strong>Strength:</strong> Strong frontend skills (React, Next.js).</li>
                <li><strong>Gap:</strong> Missing cloud deployment experience (AWS / Vercel).</li>
                <li><strong>Suggestion:</strong> Quantify impact in your project descriptions.</li>
              </ul>
            </div>
          )}
        </div>

        {/* ── Tabs Card ── */}
        <div className="card tabs-card">
          <div className="tabs-header">
            {['about', 'skills', 'projects', 'posts'].map((tab) => (
              <button
                key={tab}
                className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="tab-content">
            {/* About */}
            {activeTab === 'about' && (
              <div className="tab-pane animate-fade-in">
                <p style={{ whiteSpace: 'pre-wrap' }}>{profile.bio}</p>

                <div className="social-links mt-4">
                  {profile.github && (
                    <a href={profile.github} target="_blank" rel="noreferrer" className="social-link">
                      <Code size={20} /> GitHub
                    </a>
                  )}
                  {profile.linkedin && (
                    <a href={profile.linkedin} target="_blank" rel="noreferrer" className="social-link">
                      <Link size={20} /> LinkedIn
                    </a>
                  )}
                  {!profile.github && !profile.linkedin && (
                    <button className="social-link add-link" onClick={startEdit}>
                      <Edit2 size={16} /> Add your social links
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Skills */}
            {activeTab === 'skills' && (
              <div className="tab-pane animate-fade-in">
                <div className="skills-grid">
                  <div className="skill-category">
                    <h4>Frontend</h4>
                    <div className="skill-tags">
                      <span>React</span><span>Next.js</span><span>TypeScript</span><span>CSS</span>
                    </div>
                  </div>
                  <div className="skill-category">
                    <h4>Backend</h4>
                    <div className="skill-tags">
                      <span>Node.js</span><span>Express</span><span>MongoDB</span><span>REST APIs</span>
                    </div>
                  </div>
                  <div className="skill-category">
                    <h4>Tools</h4>
                    <div className="skill-tags">
                      <span>Git</span><span>Docker</span><span>Figma</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Projects */}
            {activeTab === 'projects' && (
              <div className="tab-pane animate-fade-in">
                <div className="project-list">
                  <div className="project-item">
                    <div className="project-header">
                      <h4>SkillBridge AI Platform</h4>
                      <div className="project-links">
                        <a href="#"><Code size={16} /></a>
                        <a href="#"><ExternalLink size={16} /></a>
                      </div>
                    </div>
                    <p>Full-stack student networking platform with AI resume feedback, real-time chat, and job board.</p>
                  </div>
                  <div className="project-item mt-4">
                    <div className="project-header">
                      <h4>E-Commerce Dashboard</h4>
                      <div className="project-links">
                        <a href="#"><Code size={16} /></a>
                        <a href="#"><ExternalLink size={16} /></a>
                      </div>
                    </div>
                    <p>Admin dashboard for inventory and sales data visualization. Built with React and Chart.js.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Posts */}
            {activeTab === 'posts' && (
              <div className="tab-pane animate-fade-in">
                {userPosts.length === 0 ? (
                  <p className="text-secondary text-center mt-4">You haven't posted anything yet.</p>
                ) : (
                  <div className="project-list">
                    {userPosts.map((post) => (
                      <div key={post.id} className="project-item mb-4">
                        <div className="project-header" style={{ display: 'flex', alignItems: 'center' }}>
                          <div className="flex items-center gap-2" style={{ flex: 1 }}>
                            <img src={post.authorPic} alt="Author" style={{ width: 32, height: 32, borderRadius: '50%' }} />
                            <div>
                              <h4 style={{ fontSize: 14 }}>{post.authorName}</h4>
                              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                {post.createdAt ? new Date(post.createdAt.toMillis()).toLocaleDateString() : 'Just now'}
                              </p>
                            </div>
                          </div>
                          <div style={{ position: 'relative' }}>
                            <button 
                              className="options-btn" 
                              onClick={() => setOpenOptionsMenu(openOptionsMenu === post.id ? null : post.id)}
                            >
                              <MoreHorizontal size={20} />
                            </button>
                            {openOptionsMenu === post.id && (
                              <div className="options-dropdown">
                                <button 
                                  className="options-item text-error"
                                  onClick={() => {
                                    setOpenOptionsMenu(null);
                                    handleDeletePost(post.id);
                                  }}
                                >
                                  <Trash2 size={16} /> Delete post
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <p className="mt-2" style={{ whiteSpace: 'pre-wrap' }}>{post.content}</p>

                        <div className="post-stats mt-4 flex gap-4 text-sm text-secondary">
                          <span>👍 {post.likedBy?.length || 0}</span>
                          <span>{post.comments || 0} comments</span>
                        </div>

                        <div className="post-actions mt-2 flex justify-between" style={{ borderTop: '1px solid var(--border-color)', paddingTop: 8 }}>
                          <button
                            className="action-btn flex items-center gap-2"
                            style={{ color: post.likedBy?.includes(user?.uid || '') ? 'var(--primary-color)' : 'var(--text-secondary)' }}
                            onClick={() => handleLike(post)}
                          >
                            <ThumbsUp size={16} fill={post.likedBy?.includes(user?.uid || '') ? 'currentColor' : 'none'} /> Like
                          </button>
                          <button
                            className="action-btn flex items-center gap-2 text-secondary"
                            onClick={() => setOpenComments({ ...openComments, [post.id]: !openComments[post.id] })}
                          >
                            <MessageCircle size={16} /> Comment
                          </button>
                          <button className="action-btn flex items-center gap-2 text-secondary" onClick={() => alert('Reposted!')}><Share2 size={16} /> Repost</button>
                          <button className="action-btn flex items-center gap-2 text-secondary" onClick={() => alert('Sent!')}><Send size={16} /> Send</button>
                        </div>

                        {openComments[post.id] && (
                          <div className="comments-section" style={{ borderTop: '1px solid var(--border-color)', marginTop: 12, paddingTop: 12 }}>
                            <div className="flex gap-2 mb-4">
                              <img
                                src={user?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.email || 'A')}&background=0a66c2&color=fff`}
                                alt="You"
                                style={{ width: 32, height: 32, borderRadius: '50%' }}
                              />
                              <input
                                type="text"
                                placeholder="Add a comment..."
                                className="post-input"
                                style={{ padding: '8px 12px', fontSize: 14, flex: 1, marginBottom: 0, border: '1px solid var(--border-color)', borderRadius: '20px', background: 'transparent', color: 'var(--text-primary)' }}
                                value={commentTexts[post.id] || ''}
                                onChange={(e) => setCommentTexts({ ...commentTexts, [post.id]: e.target.value })}
                                onKeyDown={(e) => e.key === 'Enter' && handleComment(post)}
                              />
                              <button
                                className="btn-primary"
                                style={{ padding: '6px 16px', fontSize: 14 }}
                                onClick={() => handleComment(post)}
                                disabled={!commentTexts[post.id]?.trim()}
                              >
                                Post
                              </button>
                            </div>

                            {post.commentsList && post.commentsList.map(c => (
                              <div key={c.id} className="comment-item flex gap-2 mb-3">
                                <img src={c.authorPic} alt="avatar" style={{ width: 32, height: 32, borderRadius: '50%' }} />
                                <div className="comment-bubble" style={{ background: 'var(--secondary-color)', padding: '8px 12px', borderRadius: '0 12px 12px 12px', flex: 1 }}>
                                  <div className="flex justify-between items-center mb-1">
                                    <strong style={{ fontSize: 13 }}>{c.authorName}</strong>
                                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                                      {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <p style={{ fontSize: 13 }}>{c.text}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

      </main>

      {/* ── Right Sidebar ── */}
      <aside className="profile-sidebar">
        <div className="card">
          <h3>Public profile & URL</h3>
          <p className="text-sm mt-2 text-secondary">skillbridge.ai/in/{profileSlug}</p>
        </div>

        <div className="card">
          <h3>People also viewed</h3>
          <div className="viewed-profile mt-4">
            <img src="https://i.pravatar.cc/150?img=47" alt="Emily" className="viewed-avatar" />
            <div className="viewed-info">
              <h4>Emily Chen</h4>
              <p>Software Engineering Intern</p>
            </div>
          </div>
          <div className="viewed-profile mt-4">
            <img src="https://i.pravatar.cc/150?img=33" alt="David" className="viewed-avatar" />
            <div className="viewed-info">
              <h4>David Smith</h4>
              <p>Frontend Developer</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Connections Modal */}
      {showConnections && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: 400, maxWidth: '90%', maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3>Your Connections</h3>
              <button onClick={() => setShowConnections(false)}><X size={20} /></button>
            </div>
            {following.length === 0 ? (
              <p className="text-secondary text-sm">You haven't connected with anyone yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {following.map(uid => {
                  const u = allUsers.find(x => x.uid === uid);
                  if (!u) return null;
                  return (
                    <div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img src={u.pic} alt={u.name} style={{ width: 40, height: 40, borderRadius: '50%' }} />
                      <div>
                        <h4 style={{ fontSize: 14 }}>{u.name}</h4>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{u.email}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Profile Modal (LinkedIn Style) */}
      {editing && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card edit-modal-card" style={{ width: 700, maxWidth: '95%', maxHeight: '90vh', overflowY: 'auto', padding: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid var(--border-color)', position: 'sticky', top: 0, background: 'var(--card-bg)', zIndex: 1 }}>
              <h2 style={{ fontSize: 20 }}>Edit intro</h2>
              <button onClick={cancelEdit} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="var(--text-secondary)" /></button>
            </div>
            
            <div style={{ padding: '24px', flex: 1 }}>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 24 }}>* Indicates required</p>

              {/* Basic Info */}
              <section className="edit-section" style={{ marginBottom: 32 }}>
                <h3 style={{ fontSize: 18, marginBottom: 16 }}>Basic info</h3>
                <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>First name*</label>
                    <input className="input-field" value={draft.firstName} onChange={e => setDraft({...draft, firstName: e.target.value})} style={{ marginBottom: 0 }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Last name*</label>
                    <input className="input-field" value={draft.lastName} onChange={e => setDraft({...draft, lastName: e.target.value})} style={{ marginBottom: 0 }} />
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Additional name</label>
                  <input className="input-field" value={draft.additionalName} onChange={e => setDraft({...draft, additionalName: e.target.value})} style={{ marginBottom: 0 }} />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Pronouns</label>
                  <select className="input-field" value={draft.pronouns} onChange={e => setDraft({...draft, pronouns: e.target.value})} style={{ marginBottom: 0 }}>
                    <option value="">Please select</option>
                    <option value="He/Him">He/Him</option>
                    <option value="She/Her">She/Her</option>
                    <option value="They/Them">They/Them</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Headline*</label>
                  <div style={{ position: 'relative' }}>
                    <input className="input-field" value={draft.headline} onChange={e => setDraft({...draft, headline: e.target.value})} style={{ marginBottom: 0 }} />
                    <button style={{ position: 'absolute', right: 8, top: 8, display: 'flex', alignItems: 'center', gap: 4, background: 'var(--secondary-color)', padding: '6px 12px', borderRadius: 4, fontSize: 12, color: 'var(--primary-color)', fontWeight: 600 }}>
                      <Sparkles size={14} /> AI Suggestion
                    </button>
                  </div>
                </div>
              </section>

              {/* Current position */}
              <section className="edit-section" style={{ marginBottom: 32 }}>
                <h3 style={{ fontSize: 18, marginBottom: 16 }}>Current position</h3>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Position</label>
                  <input className="input-field" value={draft.position} onChange={e => setDraft({...draft, position: e.target.value})} placeholder="e.g. Software Engineer" style={{ marginBottom: 0 }} />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Industry</label>
                  <input className="input-field" value={draft.industry} onChange={e => setDraft({...draft, industry: e.target.value})} placeholder="e.g. Information Technology" style={{ marginBottom: 0 }} />
                </div>
              </section>

              {/* Education */}
              <section className="edit-section" style={{ marginBottom: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ fontSize: 18 }}>Education</h3>
                  <span style={{ fontSize: 14, color: 'var(--primary-color)', cursor: 'pointer', fontWeight: 600 }}>+ Add new education</span>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>School*</label>
                  <input className="input-field" value={draft.school} onChange={e => setDraft({...draft, school: e.target.value})} placeholder="e.g. Stanford University" style={{ marginBottom: 0 }} />
                </div>
              </section>

              {/* Location */}
              <section className="edit-section" style={{ marginBottom: 32 }}>
                <h3 style={{ fontSize: 18, marginBottom: 16 }}>Location</h3>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Country/Region*</label>
                  <input className="input-field" value={draft.country} onChange={e => setDraft({...draft, country: e.target.value})} style={{ marginBottom: 0 }} />
                </div>
                <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Postal code</label>
                    <input className="input-field" value={draft.postalCode} onChange={e => setDraft({...draft, postalCode: e.target.value})} style={{ marginBottom: 0 }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>City*</label>
                    <input className="input-field" value={draft.city} onChange={e => setDraft({...draft, city: e.target.value})} style={{ marginBottom: 0 }} />
                  </div>
                </div>
              </section>

              {/* Contact info */}
              <section className="edit-section" style={{ marginBottom: 32 }}>
                <h3 style={{ fontSize: 18, marginBottom: 16 }}>Contact info</h3>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Profile URL</label>
                  <input className="input-field" value={`skillbridge.ai/in/${profileSlug}`} disabled style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--text-secondary)', marginBottom: 0 }} />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Email</label>
                  <input className="input-field" value={user?.email || ''} disabled style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--text-secondary)', marginBottom: 0 }} />
                </div>
                <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Phone number</label>
                    <input className="input-field" value={draft.phone} onChange={e => setDraft({...draft, phone: e.target.value})} style={{ marginBottom: 0 }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Birthday</label>
                    <input type="date" className="input-field" value={draft.birthday} onChange={e => setDraft({...draft, birthday: e.target.value})} style={{ marginBottom: 0 }} />
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 14, color: 'var(--text-secondary)', marginBottom: 4 }}>Address</label>
                  <input className="input-field" value={draft.address} onChange={e => setDraft({...draft, address: e.target.value})} style={{ marginBottom: 0 }} />
                </div>
              </section>

              {/* Summary */}
              <section className="edit-section" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 18, marginBottom: 16 }}>About / Bio</h3>
                <textarea 
                  className="input-field" 
                  value={draft.bio} 
                  onChange={e => setDraft({...draft, bio: e.target.value})} 
                  rows={4}
                  style={{ marginBottom: 0, resize: 'vertical' }}
                />
              </section>
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', position: 'sticky', bottom: 0, background: 'var(--card-bg)', zIndex: 1, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
              <button className="btn-primary" onClick={saveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
