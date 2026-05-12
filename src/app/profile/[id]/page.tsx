'use client';

import { useState, useEffect } from 'react';
import {
  MapPin, Briefcase, GraduationCap, Code, Link as LinkIcon, ExternalLink, 
  ThumbsUp, MessageCircle, Share2, Send, X, UserPlus, Check
} from 'lucide-react';
import '../profile.css';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, onSnapshot, doc, updateDoc, arrayRemove, arrayUnion, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Post } from '@/app/components/Feed';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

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
  headline: 'Member',
  position: '',
  industry: '',
  school: '',
  country: '',
  postalCode: '',
  city: '',
  phone: '',
  address: '',
  birthday: '',
  bio: '',
  github: '',
  linkedin: '',
};

export default function PublicProfile() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const profileId = params.id as string;
  
  const [activeTab, setActiveTab] = useState('about');
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [targetUser, setTargetUser] = useState<any>(null);
  
  // User's posts
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentTexts, setCommentTexts] = useState<Record<string, string>>({});
  const [following, setFollowing] = useState<string[]>([]);
  const [targetFollowing, setTargetFollowing] = useState<string[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [showConnections, setShowConnections] = useState(false);

  // If viewing own profile, redirect to /profile
  useEffect(() => {
    if (user?.uid === profileId) {
      router.push('/profile');
    }
  }, [user, profileId, router]);

  // Load target user's data
  useEffect(() => {
    if (!db || !profileId) return;
    const unsubscribe = onSnapshot(doc(db, 'users', profileId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setTargetUser(data);
        setTargetFollowing(data.following || []);
        if (data.profile) {
          setProfile({ ...DEFAULT_PROFILE, ...data.profile });
        }
      }
    });
    return unsubscribe;
  }, [profileId]);

  // Load current user's following list (to check if already connected)
  useEffect(() => {
    if (!db || !user?.uid) return;
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setFollowing(docSnap.data().following || []);
      }
    });
    return unsubscribe;
  }, [user]);

  // Fetch all users to map connection IDs
  useEffect(() => {
    if (!db) return;
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      setAllUsers(snapshot.docs.map(d => d.data()));
    });
    return unsubscribe;
  }, []);

  // Fetch target user's posts
  useEffect(() => {
    if (!db || !profileId) return;
    const q = query(
      collection(db, 'posts'),
      where('authorId', '==', profileId)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let fetched: Post[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Post, 'id'>),
      }));
      fetched.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setUserPosts(fetched);
    });
    return unsubscribe;
  }, [profileId]);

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

  const handleConnect = async () => {
    if (!db || !user) return;
    const userRef = doc(db, 'users', user.uid);
    if (following.includes(profileId)) {
      await setDoc(userRef, { following: arrayRemove(profileId) }, { merge: true });
    } else {
      await setDoc(userRef, { following: arrayUnion(profileId) }, { merge: true });
    }
  };

  if (!targetUser) {
    return <div className="container" style={{ padding: '40px', textAlign: 'center' }}>Loading profile...</div>;
  }

  const displayName = targetUser.name || targetUser.email?.split('@')[0] || 'User';
  const avatarUrl = targetUser.pic || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=0a66c2&color=fff&size=150`;
  const isConnected = following.includes(profileId);

  return (
    <div className="container profile-layout">
      <main className="profile-main">

        {/* ── Profile Header Card ── */}
        <div className="card profile-header-card">
          <div className="profile-cover"></div>

          <div className="profile-header-content">
            <div className="profile-avatar-wrapper">
              <img src={avatarUrl} alt={displayName} className="profile-avatar-large" />
            </div>

            <div className="profile-header-info mt-4">
              <div className="info-primary">
                <h1>
                  {profile.firstName ? `${profile.firstName} ${profile.lastName}` : displayName}
                  {profile.pronouns && <span style={{ fontSize: 16, color: 'var(--text-secondary)', fontWeight: 400, marginLeft: 8 }}>({profile.pronouns})</span>}
                </h1>

                <p className="headline" style={{ marginTop: 4, fontSize: 16 }}>{profile.headline || targetUser.email}</p>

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
                    {targetFollowing.length} connections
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

            <div className="profile-actions mt-4">
              <button 
                className={isConnected ? "btn-secondary flex items-center gap-2" : "btn-primary flex items-center gap-2"}
                onClick={handleConnect}
              >
                {isConnected ? <><Check size={16} /> Connected</> : <><UserPlus size={16} /> Connect</>}
              </button>
              <button className="btn-secondary flex items-center gap-2">
                <MessageCircle size={16} /> Message
              </button>
            </div>
          </div>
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
                <p style={{ whiteSpace: 'pre-wrap' }}>{profile.bio || "No bio available."}</p>

                <div className="social-links mt-4">
                  {profile.github && (
                    <a href={profile.github} target="_blank" rel="noreferrer" className="social-link">
                      <Code size={20} /> GitHub
                    </a>
                  )}
                  {profile.linkedin && (
                    <a href={profile.linkedin} target="_blank" rel="noreferrer" className="social-link">
                      <LinkIcon size={20} /> LinkedIn
                    </a>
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
                </div>
              </div>
            )}

            {/* Projects */}
            {activeTab === 'projects' && (
              <div className="tab-pane animate-fade-in">
                <p className="text-secondary">Projects will be listed here.</p>
              </div>
            )}

            {/* Posts */}
            {activeTab === 'posts' && (
              <div className="tab-pane animate-fade-in">
                {userPosts.length === 0 ? (
                  <p className="text-secondary text-center mt-4">This user hasn't posted anything yet.</p>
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
          <h3>Public profile</h3>
          <p className="text-sm mt-2 text-secondary">skillbridge.ai/profile/{profileId}</p>
        </div>
      </aside>

      {/* Connections Modal */}
      {showConnections && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: 400, maxWidth: '90%', maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3>Connections</h3>
              <button onClick={() => setShowConnections(false)}><X size={20} /></button>
            </div>
            {targetFollowing.length === 0 ? (
              <p className="text-secondary text-sm">This user hasn't connected with anyone yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {targetFollowing.map(uid => {
                  const u = allUsers.find(x => x.uid === uid);
                  if (!u) return null;
                  return (
                    <div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Link href={`/profile/${uid}`}>
                        <img src={u.pic} alt={u.name} style={{ width: 40, height: 40, borderRadius: '50%', cursor: 'pointer' }} />
                      </Link>
                      <div>
                        <Link href={`/profile/${uid}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                          <h4 style={{ fontSize: 14, cursor: 'pointer' }} className="hover:underline">{u.name}</h4>
                        </Link>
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
    </div>
  );
}
