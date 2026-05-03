import React, { useEffect, useState } from 'react';
import { db, handleFirestoreError } from '../../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { Card } from '../ui/Primitives';
import { Trophy, Medal, Star, Zap, Keyboard, Target, Calendar, RefreshCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

import { getPersonalTitle } from '../../lib/gameUtils';

interface LeaderboardUser {
  id: string;
  displayName: string;
  overallAvgEasy: number;
  overallAvgHard: number;
  easyReflexAvg: number;
  hardReflexAvg: number;
  typewriterAvg: number;
  cycleId: number;
}

type MetricType = 'overall' | 'reflex' | 'typewriter';

export const LeaderboardView: React.FC = () => {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [rankMode, setRankMode] = useState<'easy' | 'hard'>('easy');
  const [sortBy, setSortBy] = useState<MetricType>('overall');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Weekly Cycle calculation (7 days)
  const currentCycleId = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
  const [selectedCycle, setSelectedCycle] = useState(currentCycleId);

  useEffect(() => {
    setLoading(true);
    let sortField = '';
    if (sortBy === 'overall') {
      sortField = rankMode === 'easy' ? 'overallAvgEasy' : 'overallAvgHard';
    } else if (sortBy === 'reflex') {
      sortField = rankMode === 'easy' ? 'easyReflexAvg' : 'hardReflexAvg';
    } else {
      sortField = 'typewriterAvg';
    }

    const q = query(
      collection(db, 'users'), 
      where('cycleId', '==', selectedCycle),
      orderBy(sortField, 'desc'), 
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedUsers = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as LeaderboardUser[];
      setUsers(fetchedUsers);
      setLastUpdated(new Date());
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, 'get' as any, 'users');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [selectedCycle, rankMode, sortBy]);

  const getRankColor = (index: number) => {
    if (index === 0) return 'text-[#FFD700] drop-shadow-[0_0_8px_rgba(255,215,0,0.5)]'; // Gold
    if (index === 1) return 'text-[#C0C0C0] drop-shadow-[0_0_8px_rgba(192,192,192,0.5)]'; // Silver
    if (index === 2) return 'text-[#CD7F32] drop-shadow-[0_0_8px_rgba(205,127,50,0.5)]'; // Bronze
    return 'text-white/40';
  };

  const getBadgeIcon = (index: number) => {
    if (index === 0) return <Trophy className="text-[#FFD700]" size={28} />;
    if (index === 1) return <Medal className="text-[#C0C0C0]" size={24} />;
    if (index === 2) return <Medal className="text-[#CD7F32]" size={22} />;
    return <Star className="text-white/10" size={18} />;
  };

  const currentMetricValue = (user: LeaderboardUser) => {
    if (sortBy === 'overall') return (rankMode === 'easy' ? user.overallAvgEasy : user.overallAvgHard) || 0;
    if (sortBy === 'reflex') return (rankMode === 'easy' ? user.easyReflexAvg : user.hardReflexAvg) || 0;
    return user.typewriterAvg || 0;
  };

  const metricLabel = () => {
    if (sortBy === 'overall') return rankMode === 'easy' ? 'Beginner Rank' : 'Elite Rank';
    if (sortBy === 'reflex') return 'Reflex Score';
    return 'WPM Efficiency';
  };

  return (
    <div className="max-w-4xl mx-auto py-10 space-y-8">
      <div className="text-center space-y-2 relative">
        <h2 className="text-5xl font-black text-white uppercase tracking-tighter">
          Global <span className="text-cyber-green">Leaderboard</span>
        </h2>
        <div className="flex items-center justify-center gap-2 text-white/40 uppercase tracking-[0.4em] font-bold text-[10px]">
          Neural Performance Rankings
          <div className="flex items-center gap-1 ml-4 border-l border-white/10 pl-4 text-cyber-blue">
            <RefreshCcw size={10} className="animate-spin-slow" />
            Live Updates Syncing
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {/* Cycle Selection */}
        <div className="flex justify-between items-center bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <Calendar size={18} className="text-cyber-pink" />
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Weekly Cycle</span>
            <div className="flex gap-2">
              {[currentCycleId - 1, currentCycleId].map(cid => (
                <button
                  key={cid}
                  onClick={() => setSelectedCycle(cid)}
                  className={cn(
                    "px-3 py-1 rounded-md text-[10px] font-bold uppercase transition-all border",
                    selectedCycle === cid 
                      ? "bg-cyber-pink/20 text-cyber-pink border-cyber-pink/40" 
                      : "bg-white/5 text-white/20 border-white/5 hover:border-white/10"
                  )}
                >
                  {cid === currentCycleId ? "Current" : `Cycle ${cid}`}
                </button>
              ))}
            </div>
          </div>
          <div className="text-[9px] font-bold text-white/20 uppercase tracking-widest">
            Last Sync: {lastUpdated.toLocaleTimeString()}
          </div>
        </div>

        {/* Primary Toggle: Beginner vs Elite */}
        <div className="flex justify-center gap-4">
          <button 
            onClick={() => setRankMode('easy')}
            className={cn(
              "px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest border transition-all flex items-center gap-3",
              rankMode === 'easy' 
                ? "bg-cyber-green text-black border-cyber-green shadow-neon-green" 
                : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
            )}
          >
            <Target size={18} /> Beginner Arena
          </button>
          <button 
            onClick={() => setRankMode('hard')}
            className={cn(
              "px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest border transition-all flex items-center gap-3",
              rankMode === 'hard' 
                ? "bg-red-500 text-black border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]" 
                : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
            )}
          >
            <Zap size={18} /> Elite Arena
          </button>
        </div>

        {/* Secondary metric sort */}
        <div className="flex justify-center gap-2">
          {[
            { id: 'overall', label: 'Overall Rank', icon: Star },
            { id: 'reflex', label: 'Reflex Speed', icon: Zap },
            { id: 'typewriter', label: 'WPM Score', icon: Keyboard },
          ].map(m => (
            <button
              key={m.id}
              onClick={() => setSortBy(m.id as any)}
              className={cn(
                "px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all flex items-center gap-2",
                sortBy === m.id 
                  ? "bg-cyber-blue/20 text-cyber-blue border-cyber-blue/40" 
                  : "bg-white/5 text-white/30 border-white/5 hover:text-white/60"
              )}
            >
              <m.icon size={12} /> {m.label}
            </button>
          ))}
        </div>
      </div>

      <Card glow={rankMode === 'easy' ? 'green' : 'pink'} className="p-0 overflow-hidden border-white/5">
        <div className="grid grid-cols-12 px-8 py-4 border-b border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/40">
          <div className="col-span-1">Rank</div>
          <div className="col-span-7">Initiative / Operator</div>
          <div className="col-span-4 text-right">{metricLabel()}</div>
        </div>

        <div className="divide-y divide-white/5">
          {loading && users.length === 0 ? (
            <div className="p-12 text-center text-white/20 uppercase tracking-widest font-black animate-pulse">
              Synchronizing data nexus...
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-white/20 uppercase tracking-widest font-black">
              No data traces found for this arena.
            </div>
          ) : (
            users.map((user, index) => {
              const val = currentMetricValue(user);
              return (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  key={user.id}
                  className={cn(
                    "grid grid-cols-12 px-8 py-5 items-center group hover:bg-white/[0.02] transition-colors",
                    index < 3 && "bg-white/[0.01]"
                  )}
                >
                  <div className={cn("col-span-1 font-black text-xl flex items-center gap-2", getRankColor(index))}>
                    {index + 1}
                  </div>
                  
                  <div className="col-span-7 flex items-center gap-4">
                    <div className="relative">
                      <div className={cn(
                        "w-12 h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center transition-transform group-hover:rotate-12",
                        index === 0 && "border-[#FFD700]/30 shadow-[0_0_15px_rgba(255,215,0,0.1)]",
                        index === 1 && "border-[#C0C0C0]/30 shadow-[0_0_15px_rgba(192,192,192,0.1)]",
                        index === 2 && "border-[#CD7F32]/30 shadow-[0_0_15px_rgba(205,127,50,0.1)]"
                      )}>
                        {getBadgeIcon(index)}
                      </div>
                    </div>
                    <div>
                      <div className={cn(
                        "font-black text-lg tracking-tight uppercase transition-colors flex items-center gap-3",
                        index === 0 ? "text-[#FFD700]" : index === 1 ? "text-[#C0C0C0]" : index === 2 ? "text-[#CD7F32]" : "text-white"
                      )}>
                        {user.displayName}
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/40 tracking-normal">
                          {getPersonalTitle((rankMode === 'easy' ? user.overallAvgEasy : user.overallAvgHard) || 0)}
                        </span>
                      </div>
                      <div className="text-[9px] font-bold text-white/20 uppercase tracking-widest">ID: {user.id.substring(0, 8)}...</div>
                    </div>
                  </div>

                  <div className="col-span-4 text-right">
                    <div className="flex flex-col items-end">
                      <div className={cn(
                        "flex items-center justify-end gap-2 text-xl font-black transition-all",
                        rankMode === 'easy' ? "text-cyber-green glow-green" : "text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]",
                        sortBy === 'typewriter' && "text-cyber-blue glow-blue",
                        sortBy === 'reflex' && "text-cyber-pink glow-pink"
                      )}>
                        {sortBy === 'typewriter' ? <Keyboard size={16} className="text-white/20" /> : <Zap size={16} className="text-white/20" />}
                        {val.toFixed(1)}
                      </div>
                      <div className="text-[9px] font-black text-white/20 uppercase">{metricLabel()}</div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </Card>
      
      <div className="flex justify-center flex-col items-center gap-4 py-8">
        <div className="flex gap-4">
           <div className="w-2 h-2 rounded-full bg-[#FFD700] shadow-[0_0_10px_#FFD700]" />
           <div className="w-2 h-2 rounded-full bg-[#C0C0C0] shadow-[0_0_10px_#C0C0C0]" />
           <div className="w-2 h-2 rounded-full bg-[#CD7F32] shadow-[0_0_10px_#CD7F32]" />
        </div>
        <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.5em]">Global Competitive Index</p>
      </div>
    </div>
  );
};

