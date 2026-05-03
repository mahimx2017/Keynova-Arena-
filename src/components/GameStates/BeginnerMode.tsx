import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, ArrowLeft, Zap, Target } from 'lucide-react';
import { Button, Card } from '../ui/Primitives';
import { cn } from '@/src/lib/utils';
import { db, auth } from '../../lib/firebase';
import { doc, getDoc, updateDoc, serverTimestamp, increment } from 'firebase/firestore';
import { sounds } from '../../lib/sounds';
import { handleFirestoreError } from '../../lib/firebase';

import { calculateOverallAvg, checkAchievements } from '../../lib/gameUtils';
import { arrayUnion } from 'firebase/firestore';

interface TargetChar {
  id: string;
  char: string;
  x: number;
  y: number;
  expiry: number;
}

interface BeginnerModeProps {
  onBack: () => void;
}

export const BeginnerMode: React.FC<BeginnerModeProps> = ({ onBack }) => {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameOver'>('idle');
  const [difficulty, setDifficulty] = useState<'easy' | 'hard'>('easy');
  const [targets, setTargets] = useState<TargetChar[]>([]);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [level, setLevel] = useState(1);
  const [lastFeedback, setLastFeedback] = useState<{ type: 'hit' | 'miss' | 'fail', id: number } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  const spawnTime = Math.max(300, 1200 - (score * 6));
  const charLifetime = Math.max(600, 2000 - (score * 12));

  const saveResults = useCallback(async (finalScore: number) => {
    const user = auth.currentUser;
    if (!user) return;
    if (finalScore === 0) return;

    setIsSaving(true);
    const currentCycleId = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));

    try {
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const data = userDoc.data();
        const isNewCycle = data.cycleId !== currentCycleId;
        
        const updates: any = {
          cycleId: currentCycleId,
          updatedAt: serverTimestamp(),
        };

        const avgTW = isNewCycle ? 0 : (data.typewriterAvg || 0);

        if (difficulty === 'easy') {
          const newTotal = isNewCycle ? finalScore : (data.easyReflexTotal || 0) + finalScore;
          const newSessions = isNewCycle ? 1 : (data.easyReflexSessions || 0) + 1;
          const avgEasy = newTotal / newSessions;
          
          updates.easyReflexTotal = newTotal;
          updates.easyReflexSessions = newSessions;
          updates.easyReflexAvg = avgEasy;
          updates.overallAvgEasy = calculateOverallAvg(avgEasy, avgTW);
          
          // Re-calculate hard avg if exists
          if (!isNewCycle && data.hardReflexAvg) {
            updates.overallAvgHard = calculateOverallAvg(data.hardReflexAvg, avgTW);
          }
        } else {
          const newTotal = isNewCycle ? finalScore : (data.hardReflexTotal || 0) + finalScore;
          const newSessions = isNewCycle ? 1 : (data.hardReflexSessions || 0) + 1;
          const avgHard = newTotal / newSessions;

          updates.hardReflexTotal = newTotal;
          updates.hardReflexSessions = newSessions;
          updates.hardReflexAvg = avgHard;
          updates.overallAvgHard = calculateOverallAvg(avgHard, avgTW);

          // Re-calculate easy avg if exists
          if (!isNewCycle && data.easyReflexAvg) {
            updates.overallAvgEasy = calculateOverallAvg(data.easyReflexAvg, avgTW);
          }
        }

        // Reset other stats if new cycle
        if (isNewCycle) {
          if (difficulty === 'easy') {
            updates.hardReflexAvg = 0;
            updates.hardReflexTotal = 0;
            updates.hardReflexSessions = 0;
            updates.overallAvgHard = 0;
          } else {
            updates.easyReflexAvg = 0;
            updates.easyReflexTotal = 0;
            updates.easyReflexSessions = 0;
            updates.overallAvgEasy = 0;
          }
          updates.typewriterAvg = 0;
          updates.totalTypewriterWpm = 0;
          updates.typewriterSessions = 0;
        }

        // Achievement Check
        const newlyUnlocked = checkAchievements(data, { score: finalScore });
        if (newlyUnlocked.length > 0) {
          updates.achievements = arrayUnion(...newlyUnlocked);
        }

        await updateDoc(userRef, updates);
      }
    } catch (err) {
      handleFirestoreError(err, 'write' as any, `users/${user.uid}`);
    } finally {
      setIsSaving(false);
    }
  }, [difficulty]);

  const spawnTarget = useCallback(() => {
    const chars = difficulty === 'easy' 
      ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' 
      : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    const char = chars[Math.floor(Math.random() * chars.length)];
    const id = Math.random().toString(36).substr(2, 9);
    
    // Random positions between 10% and 90% to avoid edges
    const x = 10 + Math.random() * 80;
    const y = 10 + Math.random() * 80;

    setTargets(prev => [...prev, { id, char, x, y, expiry: Date.now() + charLifetime }]);
  }, [charLifetime, difficulty]);

  useEffect(() => {
    if (gameState !== 'playing') return;

    timerRef.current = window.setInterval(spawnTarget, spawnTime);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState, spawnTime, spawnTarget]);

  // Expiry check
  useEffect(() => {
    if (gameState !== 'playing') return;

    const interval = setInterval(() => {
      const now = Date.now();
      setTargets(prev => {
        const expired = prev.filter(t => t.expiry <= now);
        if (expired.length > 0) {
          setMistakes(m => m + expired.length);
          setCombo(0);
          setLastFeedback({ type: 'fail', id: Date.now() });
          sounds.playMistake();
        }
        return prev.filter(t => t.expiry > now);
      });
    }, 100);

    return () => clearInterval(interval);
  }, [gameState]);

  // Game over check
  useEffect(() => {
    if (mistakes >= 5 && gameState === 'playing') {
      setGameState('gameOver');
      saveResults(score);
      sounds.playGameOver();
    }
  }, [mistakes, gameState, score, saveResults]);

  useEffect(() => {
    setLevel(Math.floor(score / 10) + 1);
  }, [score]);

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (gameState !== 'playing') return;

    sounds.playKeyPress();
    const key = e.key.toUpperCase();
    const hitIndex = targets.findIndex(t => t.char === key);

    if (hitIndex !== -1) {
      const target = targets[hitIndex];
      setTargets(prev => prev.filter(t => t.id !== target.id));
      setScore(s => s + 1);
      
      const newCombo = combo + 1;
      setCombo(newCombo);
      
      if (newCombo % 5 === 0) {
        sounds.playCombo(Math.floor(newCombo / 5));
      } else {
        sounds.playHit();
      }
      
      setLastFeedback({ type: 'hit', id: Date.now() });
    } else {
      // Per requirement: mistakes are when target expires or wrong?
      // Count wrong key as a mistake.
      setMistakes(m => m + 1);
      setCombo(0);
      setLastFeedback({ type: 'miss', id: Date.now() });
      sounds.playMistake();
    }
  }, [gameState, targets, combo]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);

  const startGame = (diff: 'easy' | 'hard') => {
    setDifficulty(diff);
    setGameState('playing');
    setScore(0);
    setMistakes(0);
    setCombo(0);
    setLevel(1);
    setTargets([]);
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto h-[80vh] flex flex-col gap-6" ref={containerRef}>
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={onBack} className="flex items-center gap-2">
          <ArrowLeft size={18} /> Exit Arena
        </Button>
        
        <div className="flex gap-4">
          <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-center">
            <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Score</div>
            <div className="text-xl font-black text-cyber-blue">{score}</div>
          </div>
          <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-center">
            <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Level</div>
            <div className="text-xl font-black text-cyber-pink">{level}</div>
          </div>
          <div className={cn(
             "px-4 py-2 bg-white/5 border rounded-lg text-center transition-colors",
             mistakes >= 3 ? "border-red-500/50 bg-red-500/10" : "border-white/10"
          )}>
            <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Mistakes</div>
            <div className="text-xl font-black text-red-500">{mistakes}/5</div>
          </div>
        </div>
      </div>

      <div className="flex-1 border border-white/10 bg-black/40 backdrop-blur-md rounded-2xl relative overflow-hidden">
        <AnimatePresence>
          {gameState === 'idle' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/20 z-10"
            >
              <div className="p-8 bg-cyber-pink/20 rounded-full mb-6">
                <Target size={64} className="text-cyber-pink" />
              </div>
              <h2 className="text-4xl font-black text-white uppercase tracking-tight mb-2">Reflex Typing</h2>
              <p className="text-white/50 mb-8 max-w-sm text-center">
                Select your difficulty level. 5 mistakes and the connection is terminated.
              </p>
              <div className="flex gap-4">
                <Button onClick={() => startGame('easy')} variant="green" className="px-10">Easy (A-Z)</Button>
                <Button onClick={() => startGame('hard')} variant="red" className="px-10">Hard (A-Z + 0-9 + $#@)</Button>
              </div>
            </motion.div>
          )}

          {gameState === 'gameOver' && (
             <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20 backdrop-blur-lg"
            >
              <div className="text-red-500 animate-pulse mb-4">
                <AlertCircle size={80} />
              </div>
              <h2 className="text-6xl font-black text-white uppercase tracking-tighter mb-2">System Crash</h2>
              <div className="text-2xl font-bold text-white/50 mb-8 uppercase tracking-widest">Final Score: {score}</div>
              
              <div className="flex gap-4">
                <Button onClick={() => startGame(difficulty)} variant={difficulty === 'easy' ? 'green' : 'red'} className="px-12">Retry Protocol</Button>
                <Button onClick={onBack} variant="ghost" className="px-12">Exit to HQ</Button>
              </div>
            </motion.div>
          )}

          {targets.map(target => (
             <motion.div
               key={target.id}
               initial={{ scale: 0, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               exit={{ scale: 1.5, opacity: 0 }}
               style={{ left: `${target.x}%`, top: `${target.y}%` }}
               className="absolute w-14 h-14 flex items-center justify-center"
             >
                <div className="relative group">
                  <div className="absolute inset-0 bg-cyber-blue blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                  <div className="w-12 h-12 border-2 border-cyber-blue rounded-lg bg-black flex items-center justify-center text-2xl font-black text-cyber-blue shadow-neon-blue">
                    {target.char}
                  </div>
                  <motion.div 
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: charLifetime / 1000, ease: 'linear' }}
                    className="absolute -bottom-2 left-0 h-1 bg-cyber-pink shadow-neon-pink"
                  />
                </div>
             </motion.div>
          ))}
        </AnimatePresence>

        {/* Feedback indicators */}
        <AnimatePresence>
          {lastFeedback && (
            <motion.div
              key={lastFeedback.id}
              initial={{ opacity: 1, y: 0 }}
              animate={{ opacity: 0, y: -100 }}
              exit={{ opacity: 0 }}
              className={cn(
                "absolute bottom-20 left-1/2 -translate-x-1/2 text-4xl font-black uppercase tracking-tighter z-30 pointer-events-none",
                lastFeedback.type === 'hit' ? "text-cyber-blue" : "text-red-500"
              )}
            >
              {lastFeedback.type === 'hit' ? 'Hit!' : 'Mistake!'}
            </motion.div>
          )}

          {combo > 1 && (
             <motion.div
               key={`combo-${combo}`}
               initial={{ scale: 1.5, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute top-10 left-10 text-6xl font-black text-cyber-pink italic z-30 opacity-50"
             >
               {combo}X COMBO
             </motion.div>
          )}

          {mistakes === 3 && (
            <motion.div
              initial={{ y: -100 }}
              animate={{ y: 20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 px-6 py-2 bg-red-500 text-black font-black uppercase tracking-widest rounded-full z-40"
            >
              WARNING: 2 MISTAKES REMAINING
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
