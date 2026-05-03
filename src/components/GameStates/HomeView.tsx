import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Zap, Keyboard, Trophy, MousePointer2, User as UserIcon, Star } from 'lucide-react';
import { Button, Card } from '../ui/Primitives';
import { LeaderboardView } from './LeaderboardView';
import { AchievementsView } from './AchievementsView';
import { db, auth } from '../../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

interface HomeViewProps {
  onStartGame: (mode: 'beginner' | 'typewriter') => void;
}

import { getPersonalTitle } from '../../lib/gameUtils';

export const HomeView: React.FC<HomeViewProps> = ({ onStartGame }) => {
  const [userStats, setUserStats] = useState<any>(null);
  const user = auth.currentUser;

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        setUserStats(userDoc.data());
      }
    };
    fetchStats();
  }, [user]);

  const maxAvgOverall = userStats ? Math.max(userStats.overallAvgEasy || 0, userStats.overallAvgHard || 0) : 0;

  return (
    <div className="flex flex-col gap-24">
      {/* Hero Section */}
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-12 text-center pt-8">
        <div className="space-y-4">
          <motion.div
             initial={{ opacity: 0, scale: 0.9 }}
             animate={{ opacity: 1, scale: 1 }}
             className="inline-block px-4 py-1 rounded-full bg-cyber-pink/10 border border-cyber-pink/30 text-[10px] font-black text-cyber-pink uppercase tracking-[0.3em] mb-4"
          >
            v2.5 Augmented Build
          </motion.div>
          <h1 className="text-6xl md:text-9xl font-black text-white uppercase tracking-tighter leading-[0.85]">
            KeyNova <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyber-pink via-cyber-green to-cyber-blue animate-gradient-x">Arena</span>
          </h1>
          
          {userStats && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 flex items-center justify-center gap-4"
            >
              <div className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-4">
                <div className="p-2 bg-cyber-blue/20 rounded-lg">
                  <Star size={20} className="text-cyber-blue" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">Personal Rank</p>
                  <p className="text-xl font-black text-white uppercase tracking-tight">
                    {getPersonalTitle(maxAvgOverall)}
                  </p>
                </div>
              </div>
              <div className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-4">
                <div className="p-2 bg-cyber-green/20 rounded-lg">
                  <Zap size={20} className="text-cyber-green" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">Neural Link Avg</p>
                  <p className="text-xl font-black text-white uppercase tracking-tight">
                    {maxAvgOverall.toFixed(1)}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
          
          <div className="pt-12">
            <Button 
              className="px-16 py-5 text-2xl h-auto" 
              variant="pink"
              onClick={() => document.getElementById('modes')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Start Calibration
            </Button>
          </div>
        </div>
      </div>

      {/* Modes Grid */}
      <div id="modes" className="w-full grid md:grid-cols-2 gap-8 scroll-mt-32">
        <Card glow="red" className="group cursor-pointer" onClick={() => onStartGame('beginner')}>
          <div className="flex justify-between items-start mb-8">
            <div className="p-4 bg-cyber-red/20 rounded-xl group-hover:scale-110 transition-transform">
              <Zap className="text-cyber-red" size={32} />
            </div>
            <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest border border-white/10 px-3 py-1 rounded-full">
              Reflex Protocol
            </span>
          </div>
          <h3 className="text-3xl font-black text-white uppercase mb-2">Neural Reflex</h3>
          <p className="text-white/50 mb-8 font-medium leading-relaxed">
            High-speed target neutralization. Test your raw motor reflexes against 
            irregular data bursts.
          </p>
          <div className="flex items-center gap-4 text-xs font-bold text-cyber-red uppercase tracking-widest">
            <MousePointer2 size={16} /> Reflex Calibration
          </div>
        </Card>

        <Card glow="green" className="group cursor-pointer" onClick={() => onStartGame('typewriter')}>
          <div className="flex justify-between items-start mb-8">
            <div className="p-4 bg-cyber-green/20 rounded-xl group-hover:scale-110 transition-transform">
              <Keyboard className="text-cyber-green" size={32} />
            </div>
             <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest border border-white/10 px-3 py-1 rounded-full">
              Syntax Engine
            </span>
          </div>
          <h3 className="text-3xl font-black text-white uppercase mb-2">Syntax Master</h3>
          <p className="text-white/50 mb-8 font-medium leading-relaxed">
            Full sentence reconstruction. Validate your typing efficiency with 
            comprehensive WPM and accuracy metrics.
          </p>
          <div className="flex items-center gap-4 text-xs font-bold text-cyber-green uppercase tracking-widest">
            <Keyboard size={16} /> Efficiency Index
          </div>
        </Card>
      </div>

      {/* Global Standings */}
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Global <span className="text-cyber-green">Standings</span></h2>
          <p className="text-white/40 uppercase tracking-[0.4em] font-bold text-[10px] mt-2">Neural Performance Rankings</p>
        </div>
        <LeaderboardView />
      </div>

      {/* Achievements System */}
      <div id="achievements" className="scroll-mt-32">
        <AchievementsView />
      </div>
    </div>
  );
};
