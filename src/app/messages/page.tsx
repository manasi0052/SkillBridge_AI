'use client';

/**
 * Messages page — real-time chat using Firestore
 * Each conversation is stored as a Firestore sub-collection:
 *   /conversations/{conversationId}/messages/{messageId}
 *
 * onSnapshot fires every time a new message is written, so both
 * participants see it instantly without polling.
 */
import { useState, useEffect, useRef } from 'react';
import {
  Search, MoreVertical, Paperclip,
  Image as ImageIcon, Send, Smile, Loader2
} from 'lucide-react';
import './messages.css';
import {
  collection, addDoc, onSnapshot, query,
  orderBy, serverTimestamp, Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderPic: string;
  text: string;
  createdAt: Timestamp | null;
}

const DEMO_CONVERSATIONS = [
  {
    id: 'ai-coach',
    name: 'AI Career Coach',
    lastMsg: 'Ask me anything about your career!',
    time: 'Now',
    isAI: true,
    avatar: 'https://www.svgrepo.com/show/375253/google-gemini.svg',
  },
  {
    id: 'convo-sarah',
    name: 'Sarah Lee',
    lastMsg: 'Thanks for the connection!',
    time: 'Yesterday',
    isAI: false,
    avatar: 'https://i.pravatar.cc/150?img=68',
  },
  {
    id: 'convo-recruiter',
    name: 'TechCorp Recruiter',
    lastMsg: 'When are you free for a call?',
    time: 'Tue',
    isAI: false,
    avatar: 'https://i.pravatar.cc/150?img=50',
  },
];

export default function Messages() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeConvoId, setActiveConvoId] = useState('ai-coach');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // ─── Real-time listener for the active conversation ───────────────────────
  useEffect(() => {
    if (!db) return; // Firebase not configured yet
    const q = query(
      collection(db, 'conversations', activeConvoId, 'messages'),
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Message, 'id'>),
      }));
      setMessages(msgs);
    });
    return unsubscribe;
  }, [activeConvoId]);

  // Auto-scroll to bottom when messages update
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ─── Send a message ───────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!message.trim() || !user || !db) return;
    setSending(true);
    try {
      await addDoc(
        collection(db, 'conversations', activeConvoId, 'messages'),
        {
          senderId:   user.uid,
          senderName: user.displayName || 'You',
          senderPic:  user.photoURL    || `https://i.pravatar.cc/150?u=${user.uid}`,
          text:       message.trim(),
          createdAt:  serverTimestamp(),
        }
      );
      setMessage('');
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (ts: Timestamp | null) => {
    if (!ts) return '';
    return ts.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const activeConvo = DEMO_CONVERSATIONS.find((c) => c.id === activeConvoId)!;

  return (
    <div className="container msg-container">
      <div className="card msg-layout">

        {/* Left — Contacts */}
        <div className="msg-sidebar">
          <div className="msg-header">
            <h3>Messaging</h3>
            <MoreVertical size={20} className="icon-btn" />
          </div>

          <div className="msg-search">
            <Search size={16} className="search-icon" />
            <input type="text" placeholder="Search messages" />
          </div>

          <div className="msg-contacts">
            {DEMO_CONVERSATIONS.map((convo) => (
              <div
                key={convo.id}
                className={`msg-contact ${convo.id === activeConvoId ? 'active' : ''}`}
                onClick={() => setActiveConvoId(convo.id)}
              >
                <img
                  src={convo.avatar}
                  alt={convo.name}
                  className="contact-avatar"
                  style={convo.isAI ? { padding: '4px', backgroundColor: '#f0f4f8' } : {}}
                />
                <div className="contact-info">
                  <div className="contact-top">
                    <h4>
                      {convo.name}
                      {convo.isAI && <span className="ai-badge">AI</span>}
                    </h4>
                    <span className="contact-time">{convo.time}</span>
                  </div>
                  <p className="contact-last-msg">{convo.lastMsg}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right — Chat */}
        <div className="msg-chat-area">
          <div className="chat-header">
            <div>
              <h3 className="chat-title">
                {activeConvo.name}
                {activeConvo.isAI && <span className="ai-badge">AI</span>}
              </h3>
              <p className="chat-status">
                {activeConvo.isAI ? 'Online • Powered by Gemini' : 'Active now'}
              </p>
            </div>
            <MoreVertical size={20} className="icon-btn" />
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {/* Welcome system message */}
            <div className="message-bubble system-msg"><span>Today</span></div>

            {messages.length === 0 && (
              <div className="empty-chat">
                <p>No messages yet. Say hello! 👋</p>
              </div>
            )}

            {messages.map((msg) => {
              const isMine = msg.senderId === user?.uid;
              return (
                <div
                  key={msg.id}
                  className={`message-bubble ${isMine ? 'sent' : 'received'}`}
                >
                  {!isMine && (
                    <img
                      src={msg.senderPic}
                      alt={msg.senderName}
                      className="msg-avatar"
                    />
                  )}
                  <div className="msg-content">
                    <p>{msg.text}</p>
                    <span className="msg-time">{formatTime(msg.createdAt)}</span>
                  </div>
                </div>
              );
            })}
            {/* Invisible anchor to auto-scroll to */}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="chat-input-area">
            <div className="chat-input-wrapper">
              <button className="chat-action-btn"><Paperclip size={20} /></button>
              <button className="chat-action-btn"><ImageIcon size={20} /></button>
              <input
                type="text"
                placeholder={user ? 'Type a message...' : 'Sign in to chat'}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                disabled={!user || sending}
              />
              <button className="chat-action-btn"><Smile size={20} /></button>
            </div>
            <button
              className="btn-primary send-btn"
              onClick={handleSend}
              disabled={!user || sending || !message.trim()}
            >
              {sending ? <Loader2 size={18} className="spin-icon" /> : <Send size={18} />}
              Send
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
