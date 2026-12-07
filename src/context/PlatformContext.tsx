import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { SagaProfile } from '../games/shinobi-saga/types/saga'
import { loadSagaProfile, resetSagaProfile } from '../games/shinobi-saga/utils/storage'
import type { TypoRecords } from '../games/shinobi-typo/types/typo'
import { loadTypoRecords, resetTypoRecords } from '../games/shinobi-typo/utils/storage'
import type { PlayerRecords, ShinobiAvatarId } from '../types/game'
import { startThemeSong, stopThemeSong } from '../utils/bgm'
import { computeShinobiRank, type ShinobiRankInfo } from '../utils/bingoBook'
import { playJiraiyaYoowSound } from '../utils/sound'
import {
  loadPlayerRecords,
  loadUserPreferences,
  resetPlayerRecords,
  saveUserPreferences,
  type UserPreferences,
} from '../utils/storage'

interface JiraiyaBannerState {
  visible: boolean
  subtitle: string
}

interface PlatformContextValue {
  prefs: UserPreferences
  isDark: boolean
  isMuted: boolean
  isBgmOn: boolean
  avatar: ShinobiAvatarId
  records: PlayerRecords
  typoRecords: TypoRecords
  sagaProfile: SagaProfile
  jiraiyaState: JiraiyaBannerState
  rankUpBanner: ShinobiRankInfo | null
  setRecords: (next: PlayerRecords) => void
  resetRecords: () => void
  setTypoRecords: (next: TypoRecords) => void
  resetTypoRecords: () => void
  setSagaProfile: (next: SagaProfile) => void
  resetSagaProfile: () => void
  selectAvatar: (avatar: ShinobiAvatarId) => void
  toggleTheme: () => void
  toggleMute: () => void
  toggleBgm: () => void
  triggerJiraiyaYoow: (subtitle?: string, silent?: boolean) => void
}

const PlatformContext = createContext<PlatformContextValue | null>(null)

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadUserPreferences())
  const [records, setRecords] = useState<PlayerRecords>(() => loadPlayerRecords())
  const [typoRecords, setTypoRecords] = useState<TypoRecords>(() => loadTypoRecords())
  const [sagaProfile, setSagaProfile] = useState<SagaProfile>(() => loadSagaProfile())
  const [jiraiyaState, setJiraiyaState] = useState<JiraiyaBannerState>({
    visible: false,
    subtitle: 'TOAD SAGE OF MOUNT MYOBOKU!',
  })
  const [rankUpBanner, setRankUpBanner] = useState<ShinobiRankInfo | null>(null)
  const jiraiyaTimerRef = useRef<number | null>(null)
  const rankTimerRef = useRef<number | null>(null)
  const prevRankIdxRef = useRef<number | null>(null)

  useEffect(() => {
    const curr = computeShinobiRank(records, typoRecords, sagaProfile)
    if (prevRankIdxRef.current !== null && curr.levelIndex > prevRankIdxRef.current) {
      if (rankTimerRef.current !== null) window.clearTimeout(rankTimerRef.current)
      setRankUpBanner(curr)
      rankTimerRef.current = window.setTimeout(() => {
        setRankUpBanner(null)
        rankTimerRef.current = null
      }, 3400)
    }
    prevRankIdxRef.current = curr.levelIndex
  }, [records, typoRecords, sagaProfile])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.isDark)
    saveUserPreferences(prefs)
  }, [prefs])

  const shouldPlayBgm = prefs.isBgmEnabled && !prefs.isMuted

  useEffect(() => {
    if (!shouldPlayBgm) {
      stopThemeSong()
      return
    }

    const unlockAndPlay = () => {
      startThemeSong()
    }

    startThemeSong()
    window.addEventListener('pointerdown', unlockAndPlay, { once: true })
    window.addEventListener('keydown', unlockAndPlay, { once: true })

    return () => {
      window.removeEventListener('pointerdown', unlockAndPlay)
      window.removeEventListener('keydown', unlockAndPlay)
    }
  }, [shouldPlayBgm])

  useEffect(() => {
    return () => {
      stopThemeSong()
      if (jiraiyaTimerRef.current !== null) {
        window.clearTimeout(jiraiyaTimerRef.current)
      }
      if (rankTimerRef.current !== null) {
        window.clearTimeout(rankTimerRef.current)
      }
    }
  }, [])

  const triggerJiraiyaYoow = useCallback(
    (subtitle: string = 'TOAD SAGE OF MOUNT MYOBOKU!', silent: boolean = false) => {
      if (!silent) {
        playJiraiyaYoowSound(prefs.isMuted)
      }
      if (jiraiyaTimerRef.current !== null) {
        window.clearTimeout(jiraiyaTimerRef.current)
      }
      setJiraiyaState({ visible: true, subtitle })
      jiraiyaTimerRef.current = window.setTimeout(() => {
        setJiraiyaState((prev) => ({ ...prev, visible: false }))
        jiraiyaTimerRef.current = null
      }, 1750)
    },
    [prefs.isMuted],
  )

  const selectAvatar = useCallback((avatar: ShinobiAvatarId) => {
    setPrefs((prev) => ({ ...prev, avatar }))
  }, [])

  const toggleTheme = useCallback(() => {
    setPrefs((prev) => ({ ...prev, isDark: !prev.isDark }))
  }, [])

  const toggleMute = useCallback(() => {
    setPrefs((prev) => ({ ...prev, isMuted: !prev.isMuted }))
  }, [])

  const toggleBgm = useCallback(() => {
    setPrefs((prev) => {
      const nextBgm = !prev.isBgmEnabled
      if (nextBgm) {
        startThemeSong()
        return { ...prev, isBgmEnabled: true, isMuted: false }
      }
      stopThemeSong()
      return { ...prev, isBgmEnabled: false }
    })
  }, [])

  const handleResetRecords = useCallback(() => {
    setRecords(resetPlayerRecords())
  }, [])

  const handleResetTypoRecords = useCallback(() => {
    setTypoRecords(resetTypoRecords())
  }, [])

  const handleResetSagaProfile = useCallback(() => {
    setSagaProfile(resetSagaProfile())
  }, [])

  return (
    <PlatformContext.Provider
      value={{
        prefs,
        isDark: prefs.isDark,
        isMuted: prefs.isMuted,
        isBgmOn: shouldPlayBgm,
        avatar: prefs.avatar,
        records,
        typoRecords,
        sagaProfile,
        jiraiyaState,
        rankUpBanner,
        setRecords,
        resetRecords: handleResetRecords,
        setTypoRecords,
        resetTypoRecords: handleResetTypoRecords,
        setSagaProfile,
        resetSagaProfile: handleResetSagaProfile,
        selectAvatar,
        toggleTheme,
        toggleMute,
        toggleBgm,
        triggerJiraiyaYoow,
      }}
    >
      {children}
    </PlatformContext.Provider>
  )
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext)
  if (!ctx) {
    throw new Error('usePlatform must be used within a PlatformProvider')
  }
  return ctx
}
