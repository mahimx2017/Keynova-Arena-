export const getPersonalTitle = (avg: number) => {
  if (avg >= 90) return "Neural God";
  if (avg >= 80) return "The Freestyler";
  if (avg >= 70) return "Ghost in the Shell";
  if (avg >= 60) return "Data Architect";
  if (avg >= 50) return "Code Runner";
  if (avg >= 40) return "Standard Typer";
  if (avg >= 20) return "Apprentice";
  return "Rookie Runner";
};

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon name
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_link', name: 'First Sync', description: 'Complete your first typing session', icon: 'Zap', rarity: 'common' },
  { id: 'perfectionist', name: 'Perfectionist', description: 'Achieve 100% accuracy in TypeWriter mode', icon: 'Target', rarity: 'rare' },
  { id: 'speed_demon', name: 'Speed Demon', description: 'Reach 100 WPM in any mode', icon: 'Flame', rarity: 'epic' },
  { id: 'marathoner', name: 'Neural Veteran', description: 'Complete 50 total sessions', icon: 'Award', rarity: 'rare' },
  { id: 'god_mode', name: 'Neural God', description: 'Unlock the highest personal rank', icon: 'Crown', rarity: 'legendary' },
];

export const checkAchievements = (userData: any, sessionResults: { wpm?: number, accuracy?: number, score?: number, sessions?: number }) => {
  const currentAchievements = userData.achievements || [];
  const newlyUnlocked: string[] = [];

  const addIfMissing = (id: string) => {
    if (!currentAchievements.includes(id) && !newlyUnlocked.includes(id)) {
      newlyUnlocked.push(id);
    }
  };

  // Logic for each achievement
  addIfMissing('first_link');

  if (sessionResults.accuracy === 100) {
    addIfMissing('perfectionist');
  }

  if ((sessionResults.wpm || 0) >= 100 || (sessionResults.score || 0) >= 100) {
    addIfMissing('speed_demon');
  }

  const totalSessions = (userData.easyReflexSessions || 0) + (userData.hardReflexSessions || 0) + (userData.typewriterSessions || 0);
  if (totalSessions >= 50) {
    addIfMissing('marathoner');
  }

  const maxAvg = Math.max(userData.overallAvgEasy || 0, userData.overallAvgHard || 0);
  if (maxAvg >= 90) {
    addIfMissing('god_mode');
  }

  return newlyUnlocked;
};

export const calculateOverallAvg = (reflexAvg: number, typewriterAvg: number) => {
  // If one mode hasn't been played, don't let it pull down the average too hard
  if (reflexAvg === 0) return typewriterAvg;
  if (typewriterAvg === 0) return reflexAvg;
  return (reflexAvg + typewriterAvg) / 2;
};
