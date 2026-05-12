'use client';

/**
 * Feed component — real-time posts from Firestore
 * Shown to authenticated users on the home route
 */
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import './Feed.css';
import {
  ThumbsUp, MessageCircle, Share2, Send,
  Image as ImageIcon, Briefcase, Sparkles, Loader2, MoreHorizontal, Trash2
} from 'lucide-react';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  serverTimestamp, Timestamp, updateDoc, doc, arrayRemove, arrayUnion, deleteDoc, setDoc
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';

export interface PostComment {
  id: string;
  authorName: string;
  authorPic: string;
  text: string;
  createdAt: number;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorTitle: string;
  authorPic: string;
  content: string;
  likedBy: string[];
  comments: number;
  commentsList?: PostComment[];
  createdAt: Timestamp | null;
}

export default function Feed() {
  const { user } = useAuth();
  const [postText, setPostText] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentTexts, setCommentTexts] = useState<Record<string, string>>({});
  const [openOptionsMenu, setOpenOptionsMenu] = useState<string | null>(null);
  const [following, setFollowing] = useState<string[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [feedMode, setFeedMode] = useState<'discover' | 'following'>('discover');
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Real-time listener ────────────────────────────────────────────────────
  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: Post[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Post, 'id'>),
      }));
      setPosts(fetched);
    });
    return unsubscribe;
  }, []);

  // ── Listen to All Users for Suggestions ───────────────────────────────────
  useEffect(() => {
    if (!db) return;
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      setAllUsers(snapshot.docs.map(d => d.data()));
    });
    return unsubscribe;
  }, []);

  // ── Listen to User's Following List ───────────────────────────────────────
  useEffect(() => {
    if (!db || !user) return;
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setFollowing(docSnap.data().following || []);
      }
    });
    return unsubscribe;
  }, [user]);

  // ── Create post ───────────────────────────────────────────────────────────
  const handlePost = async () => {
    if (!postText.trim() || !db || !user) return;
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'posts'), {
        authorId:    user.uid,
        authorName:  user.displayName  || 'Anonymous',
        authorTitle: user.email        || 'SkillBridge Member',
        authorPic:   user.photoURL     || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email || 'A')}&background=0a66c2&color=fff`,
        content:     postText.trim(),
        likedBy:     [],
        comments:    0,
        createdAt:   serverTimestamp(),
      });
      setPostText('');
    } catch (err) {
      console.error('Error creating post:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Delete post ───────────────────────────────────────────────────────────
  const handleDeletePost = async (postId: string) => {
    if (!db || !confirm('Are you sure you want to delete this post?')) return;
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (err) {
      console.error('Error deleting post:', err);
    }
  };

  // ── Like post ─────────────────────────────────────────────────────────────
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
    const newComment: PostComment = {
      id: Date.now().toString(),
      authorName: user.displayName || 'Anonymous',
      authorPic: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email || 'A')}&background=0a66c2&color=fff`,
      text: text.trim(),
      createdAt: Date.now()
    };
    // Update document using increment for the counter and arrayUnion for the comment list
    const { increment } = await import('firebase/firestore');
    await updateDoc(postRef, { 
      commentsList: arrayUnion(newComment),
      comments: increment(1) 
    });
    setCommentTexts({ ...commentTexts, [post.id]: '' });
  };

  const formatTime = (ts: Timestamp | null) => {
    if (!ts) return 'just now';
    const diff = (Date.now() - ts.toMillis()) / 1000;
    if (diff < 60)    return 'just now';
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  // ── Handle Follow / Connect ───────────────────────────────────────────────
  const handleFollow = async (targetUserId: string) => {
    if (!db || !user) return;
    const userRef = doc(db, 'users', user.uid);
    if (following.includes(targetUserId)) {
      await setDoc(userRef, { following: arrayRemove(targetUserId) }, { merge: true });
    } else {
      await setDoc(userRef, { following: arrayUnion(targetUserId) }, { merge: true });
    }
  };

  // Dynamically derive suggested users from the users collection
  const suggestedUsers = allUsers
    .filter(u => u.uid !== user?.uid)
    .map(u => ({ id: u.uid, name: u.name, pic: u.pic, title: u.email }))
    .slice(0, 5);

  const displayedPosts = feedMode === 'following' 
    ? posts.filter(p => p.authorId === user?.uid || following.includes(p.authorId))
    : posts;

  return (
    <div className="container main-layout">
      {/* Left Sidebar */}
      <aside className="left-sidebar">
        <div className="card profile-card">
          <div className="profile-banner"></div>
          <div className="profile-info">
            <Link href="/profile">
              <img
                src={user?.photoURL || 'https://i.pravatar.cc/150?img=11'}
                alt="Profile"
                className="profile-pic"
                style={{ cursor: 'pointer' }}
              />
            </Link>
            <Link href="/profile" style={{ textDecoration: 'none', color: 'inherit' }}>
              <h2 className="profile-name" style={{ cursor: 'pointer', transition: 'color 0.2s' }} 
                  onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary-color)'}
                  onMouseOut={(e) => e.currentTarget.style.color = 'inherit'}
              >
                {user?.displayName || user?.email?.split('@')[0] || 'Welcome!'}
              </h2>
            </Link>
            <p className="profile-headline">{user?.email}</p>
          </div>
          <div className="profile-stats">
            <div className="stat-item"><span>Profile viewers</span><span className="stat-value">42</span></div>
            <div className="stat-item"><span>Connections</span><span className="stat-value">{following.length}</span></div>
          </div>
          <div className="profile-premium">
            <Sparkles size={16} className="premium-icon" />
            <span>Try Premium for $0</span>
          </div>
          <div className="profile-items">
            <span><Briefcase size={16} /> My Items</span>
          </div>
        </div>

        <div className="card communities-card">
          <h3>Recent</h3>
          <ul>
            <li># ReactJS</li>
            <li># WebDevelopment</li>
            <li># Internships</li>
          </ul>
          <h3 className="mt-4">Groups</h3>
          <ul>
            <li>Tech University Alumni</li>
            <li>Junior Developers Network</li>
          </ul>
        </div>
      </aside>

      {/* Main Feed */}
      <main className="feed">
        {/* Create Post */}
        <div className="card create-post">
          <div className="create-post-top">
            <img
              src={user?.photoURL || 'https://i.pravatar.cc/150?img=11'}
              alt="Profile"
              className="post-profile-pic"
            />
            <input
              ref={inputRef}
              type="text"
              placeholder="Share a project, idea, or update..."
              className="post-input"
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePost()}
              disabled={submitting}
            />
          </div>
          <div className="create-post-bottom">
            <button className="post-action-btn"><ImageIcon size={20} color="var(--primary-color)" /> Media</button>
            <button className="post-action-btn"><Briefcase size={20} color="#b24020" /> Job</button>
            <button
              className="post-action-btn"
              onClick={handlePost}
              disabled={submitting || !postText.trim()}
            >
              {submitting
                ? <Loader2 size={20} className="spin-icon" />
                : <Sparkles size={20} color="#e7a33e" />}
              Post
            </button>
          </div>
        </div>

        <div className="feed-divider" style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div className="feed-tabs" style={{ display: 'flex', gap: 16, fontWeight: 600, fontSize: 14 }}>
            <span 
              onClick={() => setFeedMode('discover')} 
              style={{ cursor: 'pointer', color: feedMode === 'discover' ? 'var(--text-primary)' : 'var(--text-secondary)', borderBottom: feedMode === 'discover' ? '2px solid var(--text-primary)' : 'none', paddingBottom: 4 }}
            >
              Discover
            </span>
            <span 
              onClick={() => setFeedMode('following')} 
              style={{ cursor: 'pointer', color: feedMode === 'following' ? 'var(--text-primary)' : 'var(--text-secondary)', borderBottom: feedMode === 'following' ? '2px solid var(--text-primary)' : 'none', paddingBottom: 4 }}
            >
              Following
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
            <hr style={{ width: 40, marginRight: 8, borderTop: '1px solid var(--border-color)' }} />
            <span>Sort by: <strong>Latest</strong> · {displayedPosts.length} posts</span>
          </div>
        </div>

        {/* Posts */}
        {displayedPosts.length === 0 ? (
          <div className="empty-feed card animate-fade-in">
            <Sparkles size={32} color="#e7a33e" />
            <p>No posts yet — be the first to share something!</p>
          </div>
        ) : (
          displayedPosts.map((post, i) => (
            <div key={post.id} className="card post animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="post-header">
                <Link href={`/profile/${post.authorId}`}>
                  <img src={post.authorPic} alt={post.authorName} className="post-author-pic" style={{ cursor: 'pointer' }} />
                </Link>
                <div className="post-author-info">
                  <Link href={`/profile/${post.authorId}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                    <h4 style={{ cursor: 'pointer', transition: 'color 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary-color)'}
                        onMouseOut={(e) => e.currentTarget.style.color = 'inherit'}
                    >
                      {post.authorName}
                    </h4>
                  </Link>
                  <p>{post.authorTitle}</p>
                  <span>{formatTime(post.createdAt)}</span>
                </div>
                {user?.uid === post.authorId && (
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
                )}
              </div>
              <div className="post-content"><p>{post.content}</p></div>
              <div className="post-stats">
                <span>👍 {post.likedBy?.length || 0}</span>
                <span>{post.comments || 0} comments</span>
              </div>
              <div className="post-actions">
                <button 
                  className={`action-btn ${post.likedBy?.includes(user?.uid || '') ? 'liked' : ''}`} 
                  onClick={() => handleLike(post)}
                >
                  <ThumbsUp size={20} fill={post.likedBy?.includes(user?.uid || '') ? 'currentColor' : 'none'} /> Like
                </button>
                <button 
                  className="action-btn"
                  onClick={() => setOpenComments({ ...openComments, [post.id]: !openComments[post.id] })}
                >
                  <MessageCircle size={20} /> Comment
                </button>
                <button className="action-btn" onClick={() => alert('Reposted!')}><Share2 size={20} /> Repost</button>
                <button className="action-btn" onClick={() => alert('Sent!')}><Send size={20} /> Send</button>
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
                      style={{ padding: '8px 12px', fontSize: 14, flex: 1, marginBottom: 0 }}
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
          ))
        )}
      </main>

      {/* Right Sidebar */}
      <aside className="right-sidebar">
        <div className="card recommendations-card">
          <h3>Add to your feed</h3>
          {suggestedUsers.length === 0 ? (
            <p className="text-secondary text-sm">Post something to start discovering people!</p>
          ) : (
            suggestedUsers.map(u => (
              <div key={u.id} className="recommendation-item">
                <Link href={`/profile/${u.id}`}>
                  <img src={u.pic} alt={u.name} className="rec-pic" style={{ cursor: 'pointer' }} />
                </Link>
                <div className="rec-info">
                  <Link href={`/profile/${u.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                    <h4 style={{ cursor: 'pointer', transition: 'color 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary-color)'}
                        onMouseOut={(e) => e.currentTarget.style.color = 'inherit'}
                    >
                      {u.name}
                    </h4>
                  </Link>
                  <p>{u.title}</p>
                  <button 
                    className="btn-secondary" 
                    onClick={() => handleFollow(u.id)}
                    style={{ 
                      backgroundColor: following.includes(u.id) ? 'var(--secondary-color)' : 'transparent',
                      color: following.includes(u.id) ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {following.includes(u.id) ? 'Following' : '+ Connect'}
                  </button>
                </div>
              </div>
            ))
          )}
          <button className="view-all-btn mt-2">View all recommendations →</button>
        </div>
        <div className="footer-links">
          <span>About</span><span>Accessibility</span><span>Help Center</span>
          <span>Privacy & Terms</span><span>Advertising</span>
          <div className="footer-copyright">SkillBridge AI © 2026</div>
        </div>
      </aside>
    </div>
  );
}
