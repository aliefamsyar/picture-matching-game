export { isThemeSongPlaying, startThemeSong, stopThemeSong } from './bgm'
export {
  createSeededDeck,
  createShuffledDeck,
  getTodayDateKey,
  shuffleArray,
  shuffleUnmatchedCards,
} from './deck'
export {
  calculateAccuracy,
  calculateCompletionBonus,
  calculateRaceMatchPoints,
  calculateSoloMatchPoints,
  formatTime,
} from './scoring'
export {
  playCountdownTickSound,
  playDefeatSound,
  playDuelGoSound,
  playFlipSound,
  playGenjutsuSound,
  playJiraiyaYoowSound,
  playLevelUpSound,
  playMatchSound,
  playMismatchSound,
  playSharinganSound,
  playShuffleSound,
  playSmokeBombSound,
  playTauntPopSound,
  playVictorySound,
} from './sound'
export {
  createDefaultRecords,
  loadPlayerRecords,
  loadUserPreferences,
  recordDailyWin,
  recordRaceResult,
  recordSoloWin,
  saveUserPreferences,
  type UserPreferences,
} from './storage'
