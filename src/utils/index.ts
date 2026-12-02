export { isThemeSongPlaying, startThemeSong, stopThemeSong } from './bgm'
export { createShuffledDeck, shuffleArray, shuffleUnmatchedCards } from './deck'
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
  playJiraiyaYoowSound,
  playLevelUpSound,
  playMatchSound,
  playMismatchSound,
  playShuffleSound,
  playVictorySound,
} from './sound'
export {
  createDefaultRecords,
  loadPlayerRecords,
  loadUserPreferences,
  recordRaceResult,
  recordSoloWin,
  saveUserPreferences,
  type UserPreferences,
} from './storage'
