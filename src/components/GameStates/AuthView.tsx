import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../../lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile 
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Button, Card } from '../ui/Primitives';
import { Mail, Lock, User, AlertCircle, ShieldCheck } from 'lucide-react';

export const AuthView: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        if (!displayName) throw new Error('Username is required');
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await updateProfile(user, { displayName });

        // Create user document in Firestore
        const currentCycleId = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
        await setDoc(doc(db, 'users', user.uid), {
          displayName,
          email,
          easyReflexAvg: 0,
          easyReflexTotal: 0,
          easyReflexSessions: 0,
          hardReflexAvg: 0,
          hardReflexTotal: 0,
          hardReflexSessions: 0,
          typewriterAvg: 0,
          totalTypewriterWpm: 0,
          typewriterSessions: 0,
          cycleId: currentCycleId,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('Email/Password provider not enabled in Firebase Console. Please enable it in Authentication -> Sign-in method.');
      } else {
        setError(err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-10">
      <Card glow={isLogin ? 'blue' : 'pink'} className="relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4">
          <ShieldCheck className={isLogin ? 'text-cyber-blue opacity-20' : 'text-cyber-pink opacity-20'} size={80} />
        </div>

        <div className="text-center mb-10">
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">
            {isLogin ? 'System <span className="text-cyber-blue">Login</span>' : 'Account <span className="text-cyber-pink">Creation</span>'}
          </h2>
          <div className="h-1 w-20 bg-gradient-to-r from-transparent via-white/20 to-transparent mx-auto mt-2" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <AnimatePresence mode="wait">
            {!isLogin && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Username</label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-cyber-pink transition-colors" size={18} />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-cyber-pink/50 focus:bg-white/10 transition-all font-medium"
                    placeholder="CipherName"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Email Address</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-cyber-blue transition-colors" size={18} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-cyber-blue/50 focus:bg-white/10 transition-all font-medium"
                placeholder="nerve@link.net"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Neural Key</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-cyber-blue transition-colors" size={18} />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-cyber-blue/50 focus:bg-white/10 transition-all font-medium"
                placeholder="********"
              />
            </div>
            {isLogin && (
              <p className="text-[10px] text-red-400/60 font-bold mt-2 uppercase tracking-tight text-center bg-red-400/5 py-2 rounded-lg">
                Sorry, we don't have forget password option. Kindly note the credentials.
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-xs font-bold">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <Button
            type="submit"
            variant={isLogin ? 'blue' : 'pink'}
            className="w-full py-4 text-lg"
            disabled={loading}
          >
            {loading ? 'Processing...' : (isLogin ? 'Authenticate' : 'Inaugurate Account')}
          </Button>

          <div className="text-center pt-4 border-t border-white/5">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-xs font-bold text-white/30 uppercase tracking-widest hover:text-white transition-colors"
            >
              {isLogin ? "Don't have an account? Access Signup" : "Already registered? Return to Login"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
};
