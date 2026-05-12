'use client';

/**
 * AuthContext — wraps the entire app to provide the current Firebase user.
 * Gracefully degrades when Firebase credentials are not yet configured.
 */
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  onAuthStateChanged, User, signInWithPopup,
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut as firebaseSignOut, updateProfile
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db, isConfigured } from '@/lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isFirebaseReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If Firebase isn't configured just mark loading as done
    if (!isConfigured || !auth) {
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    if (!auth) throw new Error('Firebase not configured. Add your .env.local credentials.');
    const result = await signInWithPopup(auth, googleProvider);
    if (db && result.user) {
      await setDoc(doc(db, 'users', result.user.uid), {
        uid: result.user.uid,
        name: result.user.displayName || result.user.email?.split('@')[0],
        email: result.user.email,
        pic: result.user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(result.user.displayName || result.user.email || 'A')}&background=0a66c2&color=fff`
      }, { merge: true });
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase not configured. Add your .env.local credentials.');
    const result = await signInWithEmailAndPassword(auth, email, password);
    if (db && result.user) {
      await setDoc(doc(db, 'users', result.user.uid), {
        uid: result.user.uid,
        name: result.user.displayName || result.user.email?.split('@')[0],
        email: result.user.email,
        pic: result.user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(result.user.displayName || result.user.email || 'A')}&background=0a66c2&color=fff`
      }, { merge: true });
    }
  };

  const registerWithEmail = async (email: string, password: string, name: string) => {
    if (!auth) throw new Error('Firebase not configured. Add your .env.local credentials.');
    const result = await createUserWithEmailAndPassword(auth, email, password);
    if (result.user) {
      await updateProfile(result.user, { displayName: name });
      if (db) {
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid,
          name: name,
          email: result.user.email,
          pic: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0a66c2&color=fff`
        }, { merge: true });
      }
    }
  };

  const signOut = async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseReady: isConfigured,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
