import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Lock, CheckCircle2, Zap, Target, Flame, Crown, Star } from 'lucide-react';
import { Card } from '../ui/Primitives';
import { ACHIEVEMENTS, Achievement } from '../../lib/gameUtils';
import { db, auth } from '../../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { cn } from '@/src/lib/utils';

const ICON_MAP: Record<string, React.ReactNode> = {
  Zap: <Zap size={24} />,
  Target: <Target size={24} />,
  Flame: <Flame size={24} />,
  Award: <Award size={24} />,
  Crown: <Crown size={24} />,
};

const RARITY_COLORS = {
  common: 'text-white/40 border-white/10 shadow-none',
  rare: 'text-cyber-green border-cyber-green/30 shadow-neon-green/10',
  epic: 'text-cyber-blue border-cyber-blue/30 shadow-neon-blue/10',
  legendary: 'text-cyber-pink border-cyber-pink/30 shadow-neon-pink/10',
};

export const AchievementsView: React.FC = () => {
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), (doc) => {
      if (doc.exists()) {
        setUnlockedIds(doc.data().achievements || []);
      }
    });
    return () => unsub();
  }, [user]);

  return (
    <div className="space-y-12">
      <div className="text-center">
        <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Neural <span className="text-cyber-pink">Milestones</span></h2>
        <p className="text-white/40 uppercase tracking-[0.4em] font-bold text-[10px] mt-2">Achievement Data Matrix</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ACHIEVEMENTS.map((achievement) => {
          const isUnlocked = unlockedIds.includes(achievement.id);
          
          return (
            <Card 
              key={achievement.id}
              glow={isUnlocked ? (achievement.rarity === 'legendary' ? 'pink' : achievement.rarity === 'epic' ? 'blue' : 'green') : 'none'}
              className={cn(
                "relative group transition-all duration-500",
                !isUnlocked && "opacity-50 grayscale"
              )}
            >
              <div className="flex items-start gap-6">
                <div className={cn(
                  "p-4 rounded-2xl bg-white/5 border flex items-center justify-center shrink-0",
                  isUnlocked ? RARITY_COLORS[achievement.rarity] : "border-white/5 text-white/20"
                )}>
                  {ICON_MAP[achievement.icon] || <Award size={24} />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight truncate">
                      {achievement.name}
                    </h3>
                    {isUnlocked && <CheckCircle2 size={16} className="text-cyber-green shrink-0" />}
                    {!isUnlocked && <Lock size={16} className="text-white/20 shrink-0" />}
                  </div>
                  <p className="text-xs text-white/40 font-medium leading-relaxed mb-4">
                    {achievement.description}
                  </p>
                  
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border",
                      isUnlocked ? RARITY_COLORS[achievement.rarity] : "text-white/20 border-white/5"
                    )}>
                      {achievement.rarity}
                    </span>
                    {isUnlocked && (
                      <span className="text-[8px] font-black uppercase tracking-widest text-cyber-blue">
                        Unlocked
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {isUnlocked && (
                <motion.div
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none rounded-3xl"
                />
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};
