import { useState } from 'react'
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Crown,
  Globe,
  Play,
  RefreshCw,
  SplitSquareHorizontal,
} from 'lucide-react'
import { MULTIPLAYER_RACE_LEVELS } from '../data/gameConfig'
import type { AiSpeed, MultiplayerSetup } from '../types/game'

interface MultiplayerLobbyProps {
  setup: MultiplayerSetup
  onChangeSetup: (next: MultiplayerSetup) => void
  onBack: () => void
  onStartRace: () => void
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export function MultiplayerLobby({
  setup,
  onChangeSetup,
  onBack,
  onStartRace,
}: MultiplayerLobbyProps) {
  const [copied, setCopied] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(setup.roomCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const handleContinue = () => {
    const trimmedP1 = setup.playerOneName.trim()
    if (!trimmedP1) {
      setErrorMessage('Please enter a name for Shinobi 1.')
      return
    }
    if (setup.subMode === 'local-split' && !setup.playerTwoName.trim()) {
      setErrorMessage('Please enter a name for Shinobi 2.')
      return
    }
    if (setup.subMode === 'online') {
      const cleaned = setup.roomCode.trim().toUpperCase()
      if (!/^[A-Z0-9]{4,8}$/.test(cleaned)) {
        setErrorMessage('Enter a valid 4–8 character scroll room code.')
        return
      }
    }
    setErrorMessage(null)
    onStartRace()
  }

  const aiSpeeds: { id: AiSpeed; label: string; jp: string; hint: string }[] = [
    { id: 'casual', label: 'Genin', jp: '下忍', hint: 'Steady pace' },
    { id: 'pro', label: 'Chunin', jp: '中忍', hint: 'Sharp memory' },
    { id: 'master', label: 'Kage', jp: '影', hint: 'Lightning fast' },
  ]

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 dark:bg-slate-800 px-3.5 py-2 text-sm font-black text-slate-900 dark:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Village</span>
      </button>

      <section className="anime-panel p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 border-2 border-slate-900 text-white flex items-center justify-center shadow-[3px_3px_0px_#0f172a]">
            {setup.subMode === 'online' ? (
              <Globe className="h-6 w-6" />
            ) : setup.subMode === 'local-split' ? (
              <SplitSquareHorizontal className="h-6 w-6" />
            ) : (
              <Bot className="h-6 w-6" />
            )}
          </div>
          <div>
            <span className="inline-block -skew-x-6 rounded-md bg-red-600 border border-slate-900 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
              中忍試験 · CHUNIN EXAM LOBBY
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
              {setup.subMode === 'online'
                ? 'Online Shinobi Room'
                : setup.subMode === 'local-split'
                  ? 'Local 2P Split-Screen'
                  : 'Duel vs Shinobi AI'}
            </h1>
          </div>
        </div>

        {/* Player Names */}
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {setup.subMode === 'local-split' ? 'Shinobi 1 Name' : 'Your Shinobi Name'}
            </span>
            <input
              type="text"
              maxLength={20}
              value={setup.playerOneName}
              onChange={(e) => onChangeSetup({ ...setup, playerOneName: e.target.value })}
              placeholder="Naruto"
              className="w-full rounded-xl border-2 border-slate-900/25 dark:border-orange-400/35 bg-amber-50/70 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </label>

          {setup.subMode === 'local-split' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Shinobi 2 Name
              </span>
              <input
                type="text"
                maxLength={20}
                value={setup.playerTwoName}
                onChange={(e) => onChangeSetup({ ...setup, playerTwoName: e.target.value })}
                placeholder="Sasuke"
                className="w-full rounded-xl border-2 border-slate-900/25 dark:border-red-500/35 bg-amber-50/70 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </label>
          )}
        </div>

        {/* Online Room Controls */}
        {setup.subMode === 'online' && (
          <div className="rounded-2xl border-2 border-slate-900/20 dark:border-red-500/25 bg-amber-50/70 dark:bg-slate-900/70 p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-900/15 dark:border-slate-700">
              <button
                type="button"
                onClick={() =>
                  onChangeSetup({
                    ...setup,
                    isHost: true,
                    roomCode: setup.roomCode || generateRoomCode(),
                  })
                }
                className={`rounded-lg py-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  setup.isHost
                    ? 'bg-orange-500 text-white border border-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Create Room (Host)
              </button>
              <button
                type="button"
                onClick={() => onChangeSetup({ ...setup, isHost: false, roomCode: '' })}
                className={`rounded-lg py-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  !setup.isHost
                    ? 'bg-red-600 text-white border border-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Join Room (Guest)
              </button>
            </div>

            {setup.isHost ? (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Enter the arena first, then share this scroll code with your rival on another browser or phone:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[160px] rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-900 dark:border-orange-400/50 px-4 py-2.5 text-center font-mono text-xl font-black tracking-[0.25em] text-orange-600 dark:text-orange-400">
                    {setup.roomCode}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 text-slate-900 px-3.5 py-3 text-xs font-black"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSetup({ ...setup, roomCode: generateRoomCode() })}
                    title="Generate new room code"
                    className="anime-btn inline-flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-3"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <label className="block space-y-1.5">
                <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Enter Host&apos;s Scroll Code
                </span>
                <input
                  type="text"
                  maxLength={8}
                  value={setup.roomCode}
                  onChange={(e) =>
                    onChangeSetup({
                      ...setup,
                      roomCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                    })
                  }
                  placeholder="e.g. X7K9P2"
                  className="w-full rounded-xl border-2 border-slate-900 dark:border-orange-400/50 bg-white dark:bg-slate-800 px-4 py-2.5 font-mono text-lg font-black tracking-[0.25em] uppercase text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </label>
            )}
          </div>
        )}

        {/* AI Speed Selector */}
        {setup.subMode === 'ai-rival' && (
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
              AI Rival Rank
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {aiSpeeds.map((item) => {
                const active = setup.aiSpeed === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSetup({ ...setup, aiSpeed: item.id })}
                    className={`rounded-2xl border-2 p-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-slate-900 dark:border-orange-400 bg-orange-100 dark:bg-red-950/50 shadow-[3px_3px_0px_#0f172a]'
                        : 'border-slate-900/20 dark:border-slate-700 hover:border-slate-900 bg-white/70 dark:bg-slate-900/60'
                    }`}
                  >
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-orange-400 text-slate-900 border border-slate-900">
                      {item.jp}
                    </span>
                    <p className="text-sm font-black text-slate-900 dark:text-white mt-1.5">
                      {item.label}
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {item.hint}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* 4-Level Ladder */}
        <div className="rounded-2xl border-2 border-slate-900/15 dark:border-red-500/25 bg-amber-50/50 dark:bg-slate-900/60 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Crown className="h-4 w-4 text-amber-500" />
            <span>4-Stage Path to Hokage</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {MULTIPLAYER_RACE_LEVELS.map((lvl) => (
              <div
                key={lvl.level}
                className="rounded-xl bg-white dark:bg-slate-800 border border-slate-900/15 dark:border-slate-700 px-3 py-2 space-y-0.5"
              >
                <p className="font-black text-slate-900 dark:text-white">
                  {lvl.jpLabel} · Lv {lvl.level}
                </p>
                <p className="font-bold text-orange-600 dark:text-orange-400">
                  {lvl.rows}×{lvl.cols} · {lvl.pairs} pairs
                </p>
              </div>
            ))}
          </div>
        </div>

        {errorMessage && (
          <p className="text-sm font-black text-red-600 dark:text-red-400" role="alert">
            {errorMessage}
          </p>
        )}

        <button
          type="button"
          onClick={handleContinue}
          className="anime-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 via-red-600 to-amber-500 text-white font-black text-base py-4 px-6 uppercase tracking-wider"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>{setup.subMode === 'online' ? 'Open Shinobi Room' : 'Start 4-Level Exam'}</span>
        </button>
      </section>
    </div>
  )
}
