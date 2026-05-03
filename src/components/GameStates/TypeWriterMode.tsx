import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Clock, Zap, Target, BookOpen, Code } from 'lucide-react';
import { Button, Card } from '../ui/Primitives';
import { cn } from '@/src/lib/utils';
import { db, auth } from '../../lib/firebase';
import { doc, getDoc, updateDoc, serverTimestamp, increment } from 'firebase/firestore';
import { sounds } from '../../lib/sounds';
import { handleFirestoreError } from '../../lib/firebase';
import { GoogleGenAI } from "@google/genai";
import { calculateOverallAvg, checkAchievements } from '../../lib/gameUtils';
import { arrayUnion } from 'firebase/firestore';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SENTENCES = {
  easy: [
    "The quick brown fox jumps over the lazy dog.",
    "Practice makes a man perfect in every field.",
    "Success is not final, failure is not fatal.",
    "Technology is best when it brings people together.",
    "The core of the system is now stable and ready.",
    "Web applications are the future of software.",
    "Design thinking helps solve complex problems.",
    "Stay hungry, stay foolish, keep pushing boundaries."
  ],
  hard: [
    "In the cyberpunk future, neural synchronization protocols are mandatory for all elite data technicians working within the perimeter.",
    "Asynchronous parallel processing units have reached critical temperature thresholds, necessitating immediate diagnostic verification.",
    "Quantum cryptography algorithms ensure the integrity of the centralized nexus against unauthorized infiltration attempts from the outside.",
    "Deep learning neural networks are processing petabytes of encrypted traffic across the global backbone infrastructure.",
    "Hardware level virtualization provides a secure sandbox for executing potentially malicious biometric authentication scripts.",
    "Thermonuclear power generation facilities require sub-millisecond response times from automated safety shutdown sequences."
  ]
};

interface TypeWriterModeProps {
  onBack: () => void;
}

export const TypeWriterMode: React.FC<TypeWriterModeProps> = ({ onBack }) => {
  const [difficulty, setDifficulty] = useState<keyof typeof SENTENCES>('easy');
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'result'>('idle');
  const [targetSentence, setTargetSentence] = useState('');
  const [userInput, setUserInput] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [endTime, setEndTime] = useState<number | null>(null);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isFetchingSentence, setIsFetchingSentence] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchDynamicSentence = async (diff: keyof typeof SENTENCES) => {
    setIsFetchingSentence(true);
    try {
      const prompt = diff === 'easy' 
        ? "Generate a single simple, inspirational, or tech-themed sentence (around 10 words) for a typing test. Return ONLY the sentence text, no quotes or metadata."
        : "Generate a single complex, technical, or 'cyberpunk core' themed long sentence (around 20-30 words) involving high-tech concepts for an elite typing test. Return ONLY the sentence text, no quotes or metadata.";

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const sentence = response.text?.trim() || "";
      if (sentence && sentence.length > 5) {
        return sentence;
      }
      throw new Error("Invalid sentence generated");
    } catch (error) {
      console.error("Gemini fetch failed, using fallback:", error);
      const list = SENTENCES[diff];
      return list[Math.floor(Math.random() * list.length)];
    } finally {
      setIsFetchingSentence(false);
    }
  };

  const saveResults = useCallback(async (finalWpm: number, finalAcc: number) => {
    const user = auth.currentUser;
    if (!user) return;

    setIsSaving(true);
    const currentCycleId = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));

    try {
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const data = userDoc.data();
        const isNewCycle = data.cycleId !== currentCycleId;
        
        const sessions = isNewCycle ? 1 : (data.typewriterSessions || 0) + 1;
        const totalWpm = isNewCycle ? finalWpm : (data.totalTypewriterWpm || 0) + finalWpm;
        const avgTypewriter = totalWpm / sessions;
        
        const updates: any = {
          totalTypewriterWpm: totalWpm,
          typewriterSessions: sessions,
          typewriterAvg: avgTypewriter,
          cycleId: currentCycleId,
          updatedAt: serverTimestamp(),
        };

        // Update overall averages
        const avgEasy = isNewCycle ? 0 : (data.easyReflexAvg || 0);
        const avgHard = isNewCycle ? 0 : (data.hardReflexAvg || 0);
        
        updates.overallAvgEasy = calculateOverallAvg(avgEasy, avgTypewriter);
        updates.overallAvgHard = calculateOverallAvg(avgHard, avgTypewriter);

        // Reset other stats if new cycle
        if (isNewCycle) {
          updates.easyReflexAvg = 0;
          updates.easyReflexTotal = 0;
          updates.easyReflexSessions = 0;
          updates.hardReflexAvg = 0;
          updates.hardReflexTotal = 0;
          updates.hardReflexSessions = 0;
          updates.overallAvgEasy = avgTypewriter / 2;
          updates.overallAvgHard = avgTypewriter / 2;
        }

        // Achievement Check
        const newlyUnlocked = checkAchievements(data, { wpm: finalWpm, accuracy: finalAcc });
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
  }, []);

  const startLevel = async (diff: keyof typeof SENTENCES) => {
    setDifficulty(diff);
    setGameState('playing'); // Set playing first to show loading state if needed
    
    const sentence = await fetchDynamicSentence(diff);
    
    setTargetSentence(sentence);
    setUserInput('');
    setStartTime(null);
    setEndTime(null);
    setWpm(0);
    setAccuracy(100);
    setIsError(false);
    setTimeout(() => inputRef.current?.focus(), 10);
  };

  const calculateStats = useCallback(() => {
    if (!startTime) return;
    const now = Date.now();
    const timeSpent = (now - startTime) / 1000 / 60; // minutes
    const wordsTyped = userInput.trim().split(/\s+/).length;
    const currentWpm = Math.round(wordsTyped / timeSpent) || 0;
    setWpm(currentWpm);

    // Accuracy
    let mistakes = 0;
    for (let i = 0; i < userInput.length; i++) {
      if (userInput[i] !== targetSentence[i]) {
        mistakes++;
      }
    }
    const currentAcc = Math.round(((userInput.length - mistakes) / userInput.length) * 100) || 100;
    setAccuracy(currentAcc);
  }, [userInput, targetSentence, startTime]);

  useEffect(() => {
    if (gameState === 'playing' && userInput.length > 0) {
      calculateStats();
    }
  }, [userInput, gameState, calculateStats]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (!startTime) setStartTime(Date.now());

    sounds.playKeyPress();

    // Check if current character matches
    if (value.length > 0) {
       const isMatch = targetSentence.startsWith(value);
       if (!isMatch && !isError) {
         sounds.playMistake();
       }
       setIsError(!isMatch);
    } else {
       setIsError(false);
    }

    setUserInput(value);

    if (value === targetSentence) {
      const now = Date.now();
      setEndTime(now);
      setGameState('result');
      sounds.playSuccess();
      
      // Calculate final stats for saving
      if (startTime) {
        const timeSpent = (now - startTime) / 1000 / 60;
        const wordsTyped = value.trim().split(/\s+/).length;
        const finalWpm = Math.round(wordsTyped / timeSpent) || 0;
        
        // Calculate accuracy
        let mistakes = 0;
        for (let i = 0; i < value.length; i++) {
          if (value[i] !== targetSentence[i]) {
            mistakes++;
          }
        }
        const finalAcc = Math.round(((value.length - mistakes) / value.length) * 100) || 100;
        
        saveResults(finalWpm, finalAcc);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8">
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={onBack} className="flex items-center gap-2">
          <ArrowLeft size={18} /> Neural Outlink
        </Button>
        <div className="flex gap-4">
           {['easy', 'hard'].map(d => (
             <button
               key={d}
               onClick={() => startLevel(d as any)}
               className={cn(
                 "px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all border",
                 difficulty === d 
                  ? "bg-cyber-blue text-black border-cyber-blue shadow-neon-blue" 
                  : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
               )}
             >
               {d === 'easy' ? 'Beginner' : 'Elite'}
             </button>
           ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {gameState === 'idle' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card glow="blue" className="p-20 text-center">
              <div className="p-6 bg-cyber-blue/20 rounded-full w-fit mx-auto mb-8">
                 <BookOpen size={48} className="text-cyber-blue" />
              </div>
              <h2 className="text-4xl font-black text-white uppercase tracking-tight mb-4">Syntax Protocol</h2>
              <p className="text-white/50 mb-12 max-w-lg mx-auto italic">
                Select your difficulty level to begin the data reconstruction sequence. Accuracy is paramount.
              </p>
              <div className="grid grid-cols-2 gap-4">
                 <Button onClick={() => startLevel('easy')} variant="blue" size="lg" className="h-20 text-xl">Beginner Training</Button>
                 <Button onClick={() => startLevel('hard')} variant="blue" size="lg" className="h-20 text-xl">Elite Calibration</Button>
              </div>
            </Card>
          </motion.div>
        )}

        {gameState === 'playing' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-12"
          >
            {isFetchingSentence ? (
              <div className="flex flex-col items-center justify-center min-h-[400px] gap-8">
                <div className="w-16 h-16 border-4 border-cyber-blue border-t-transparent rounded-full animate-spin shadow-neon-blue" />
                <p className="text-xs font-black uppercase tracking-[0.5em] text-white/40 animate-pulse">Initializing Dynamic Protocol...</p>
              </div>
            ) : (
              <>
                <div className="flex justify-center gap-12">
                   <div className="text-center group">
                      <div className="text-5xl font-black text-cyber-blue glow-blue group-hover:scale-110 transition-transform">
                        {wpm}
                      </div>
                      <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em] mt-2">WPM Efficiency</div>
                   </div>
                   <div className="text-center group">
                      <div className={cn(
                        "text-5xl font-black glow-pink transition-all group-hover:scale-110",
                        accuracy < 90 ? "text-red-500" : "text-cyber-pink"
                      )}>
                        {accuracy}%
                      </div>
                      <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em] mt-2">Neural Accuracy</div>
                   </div>
                </div>

                <Card glow="none" className="relative p-12 min-h-[200px] flex items-center justify-center overflow-hidden">
                   <div className="absolute top-0 left-0 w-full h-1 bg-cyber-blue/20">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(userInput.length / targetSentence.length) * 100}%` }}
                        className="h-full bg-cyber-blue shadow-neon-blue"
                      />
                   </div>
                   
                   <div className="text-3xl font-mono leading-relaxed tracking-tight text-white/20 select-none relative z-10 w-full text-center">
                      <span className="text-white/90 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                        {userInput}
                      </span>
                      <span className={cn(
                        "relative",
                        isError && "text-red-500 bg-red-500/20"
                      )}>
                        {targetSentence.substring(userInput.length)}
                        <motion.span 
                           animate={{ opacity: [1, 0] }} 
                           transition={{ repeat: Infinity, duration: 0.6 }}
                           className="absolute left-0 bottom-0 w-4 h-1 bg-cyber-blue"
                        />
                      </span>
                   </div>
                </Card>

                <input
                  ref={inputRef}
                  type="text"
                  value={userInput}
                  onChange={handleInputChange}
                  className="absolute opacity-0 -z-50 pointer-events-none"
                  autoFocus
                />
                
                <p className="text-center text-white/20 uppercase text-[10px] font-bold tracking-[0.5em] animate-pulse">
                  [ Input Active - Do Not Break Link ]
                </p>
              </>
            )}
          </motion.div>
        )}

        {gameState === 'result' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-8"
          >
            <Card glow="blue" className="w-full p-12 text-center relative overflow-hidden">
              <motion.div 
                initial={{ rotate: 0 }} 
                animate={{ rotate: 360 }} 
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute -top-24 -right-24 w-64 h-64 border border-cyber-blue/10 rounded-full"
              />
              
              <h2 className="text-4xl font-black text-white uppercase mb-12">Session Summary</h2>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
                 <div className="space-y-1">
                   <div className="text-huge font-black text-cyber-blue glow-blue text-5xl">{wpm}</div>
                   <div className="text-[10px] text-white/30 uppercase font-black">Words Per Minute</div>
                 </div>
                 <div className="space-y-1">
                   <div className="text-huge font-black text-cyber-pink glow-pink text-5xl">{accuracy}%</div>
                   <div className="text-[10px] text-white/30 uppercase font-black">Accuracy</div>
                 </div>
                 <div className="space-y-1">
                   <div className="text-huge font-black text-white text-5xl">
                     {Math.floor(((endTime! - startTime!) / 1000))}s
                   </div>
                   <div className="text-[10px] text-white/30 uppercase font-black">Time Elapsed</div>
                 </div>
                 <div className="space-y-1">
                   <div className="text-huge font-black text-cyber-blue text-5xl">
                     {wpm > 80 ? 'Elite' : wpm > 40 ? 'Pro' : 'Trainee'}
                   </div>
                   <div className="text-[10px] text-white/30 uppercase font-black">Rank Grade</div>
                 </div>
              </div>

              <div className="flex gap-4 justify-center">
                 <Button onClick={() => startLevel(difficulty)} className="px-12">Re-initialize</Button>
                 <Button onClick={onBack} variant="ghost" className="px-12">Back to HQ</Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
