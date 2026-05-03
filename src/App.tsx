import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CyberBackground } from './components/CyberBackground';
import { HomeView } from './components/GameStates/HomeView';
import { BeginnerMode } from './components/GameStates/BeginnerMode';
import { TypeWriterMode } from './components/GameStates/TypeWriterMode';
import { AuthView } from './components/GameStates/AuthView';
import { LeaderboardView } from './components/GameStates/LeaderboardView';
import { Facebook, Cpu, Zap, Code, Mail, LogOut, Trophy, User as UserIcon, Volume2, VolumeX, Award } from 'lucide-react';
import { Button, Card } from './components/ui/Primitives';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db, handleFirestoreError } from './lib/firebase';
import { signOut } from 'firebase/auth';
import { sounds } from './lib/sounds';
import { doc, getDoc } from 'firebase/firestore';

import { getPersonalTitle } from './lib/gameUtils';

type ViewState = 'home' | 'beginner' | 'typewriter';

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [user, loading] = useAuthState(auth);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [userRank, setUserRank] = useState<string>('Rookie Runner');

  useEffect(() => {
    const fetchRank = async () => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            const maxAvg = Math.max(data.overallAvgEasy || 0, data.overallAvgHard || 0);
            setUserRank(getPersonalTitle(maxAvg));
          }
        } catch (err) {
          handleFirestoreError(err, 'get' as any, `users/${user.uid}`);
        }
      }
    };
    fetchRank();
  }, [user, view]);

  const toggleSound = () => {
    const newState = !soundEnabled;
    setSoundEnabled(newState);
    sounds.setEnabled(newState);
  };

  const handleLogout = () => {
    signOut(auth);
    setView('home');
  };

  const renderView = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <div className="w-16 h-16 border-4 border-cyber-pink border-t-transparent rounded-full animate-spin shadow-neon-pink" />
          <p className="text-xs font-black uppercase tracking-[0.5em] text-white/40 animate-pulse">Neural Synchronization...</p>
        </div>
      );
    }

    if (!user) {
      return <AuthView />;
    }

    switch (view) {
      case 'home':
        return <HomeView onStartGame={(mode) => setView(mode)} />;
      case 'beginner':
        return <BeginnerMode onBack={() => setView('home')} />;
      case 'typewriter':
        return <TypeWriterMode onBack={() => setView('home')} />;
      default:
        return <HomeView onStartGame={(mode) => setView(mode)} />;
    }
  };

  return (
    <div className="min-h-screen font-sans selection:bg-cyber-pink selection:text-black">
      <CyberBackground />
      
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 p-6 flex justify-between items-center backdrop-blur-sm border-b border-white/5">
        <div 
          className="flex items-center gap-2 cursor-pointer group"
          onClick={() => setView('home')}
        >
          <div className="w-10 h-10 bg-cyber-pink rounded-lg flex items-center justify-center shadow-neon-pink group-hover:rotate-12 transition-transform">
            <Cpu className="text-black" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter text-white uppercase leading-none">
              KeyNova <span className="text-cyber-pink">Arena</span>
            </h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Powered by Orion-FN</p>
          </div>
        </div>

        <nav className="hidden md:flex gap-8 items-center text-xs font-bold uppercase tracking-widest text-white/40">
          <button onClick={() => setView('home')} className="hover:text-cyber-pink transition-colors">Home</button>
          <button 
            onClick={() => {
              setView('home');
              setTimeout(() => document.getElementById('modes')?.parentElement?.lastElementChild?.scrollIntoView({ behavior: 'smooth' }), 100);
            }} 
            className="flex items-center gap-2 hover:text-cyber-green transition-colors text-cyber-green"
          >
            <Trophy size={14} /> Leaderboard
          </button>
          
          <button 
            onClick={() => {
              setView('home');
              setTimeout(() => document.getElementById('achievements')?.scrollIntoView({ behavior: 'smooth' }), 100);
            }} 
            className="flex items-center gap-2 hover:text-cyber-pink transition-colors text-cyber-pink"
          >
            <Award size={14} /> Achievements
          </button>
          
          <button 
            onClick={toggleSound}
            className="p-2 bg-white/5 border border-white/10 rounded-lg hover:text-cyber-pink transition-colors"
            title={soundEnabled ? "Mute Audio" : "Unmute Audio"}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <a href="#contact" className="hover:text-cyber-pink transition-colors underline decoration-cyber-pink/50 underline-offset-4">Contact</a>
          {user && (
            <div className="flex items-center gap-6 border-l border-white/10 pl-8">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-cyber-blue">
                  <UserIcon size={16} />
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-cyber-blue font-black uppercase text-[11px]">
                    {user.displayName}
                  </span>
                  <span className="text-[9px] font-black text-white/30 tracking-widest uppercase">
                    {userRank}
                  </span>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg hover:bg-red-500 hover:text-black transition-all group"
                title="Disconnect Neural Link"
              >
                <LogOut size={16} className="group-hover:-translate-x-0.5 transition-transform" />
              </button>
            </div>
          )}
        </nav>
      </header>

      <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto min-h-[80vh]">
        <AnimatePresence mode="wait">
          <motion.div
            key={view + (user?.uid || 'guest')}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "circOut" }}
            className="w-full h-full"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer / Contact */}
      <footer id="contact" className="py-20 px-6 border-t border-white/5">
        <div className="max-w-4xl mx-auto">
          <Card glow="pink" className="flex flex-col md:flex-row items-center justify-between gap-8 p-12 overflow-hidden relative">
             <div className="absolute top-0 right-0 w-64 h-64 bg-cyber-pink/5 blur-[100px] pointer-events-none" />
             <div className="flex flex-col gap-2">
               <h2 className="text-3xl font-black text-white uppercase tracking-tight">Contact <span className="text-cyber-pink">Developer</span></h2>
               <p className="text-white/60 font-medium">Orion-FN Team - Innovation through Code</p>
               <div className="flex gap-4 mt-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-white/40 uppercase tracking-widest">
                    <Mail size={14} className="text-cyber-pink" /> contact@orion-fn.com
                  </div>
               </div>
             </div>
             
             <button 
                className="group flex items-center gap-3 px-8 h-14 rounded-lg bg-cyber-pink/10 border border-cyber-pink text-cyber-pink font-black uppercase text-sm hover:bg-cyber-pink hover:text-black shadow-neon-pink transition-all"
                onClick={() => window.open('https://www.facebook.com/orion.pax.bd', '_blank')}
             >
                <Facebook size={24} />
                <span>Contact on Facebook</span>
             </button>
          </Card>
          
          <div className="mt-20 text-center flex flex-col gap-4">
            <p className="text-[10px] text-white/20 uppercase tracking-[0.5em] font-black italic">
              © 2026 KeyNova Arena. All Systems Online.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
