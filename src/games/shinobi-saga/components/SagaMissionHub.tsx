import { ArrowLeft, Check, Coins, Flame, RotateCcw, Send, Shield, Swords, Trophy, Zap } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getAvatarMeta, ShinobiAvatar } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
import { loadShinobiCallsign } from '../../../utils/matchLeaderboard'
import {
  computeProfileStats,
  getLoadoutSkillIds,
  SAGA_ELEMENTS,
  SAGA_JUTSU_BY_ID,
  SAGA_MISSIONS,
  SAGA_ULTIMATES,
  upgradeCost,
  xpForNextLevel,
} from '../data/sagaData'
import type {
  SagaElement,
  SagaFighter,
  SagaLeaderboardCategory,
  SagaMission,
  SagaTurnEvent,
} from '../types/saga'
import {
  chooseBossMove,
  computeBattleScore,
  createBossFighter,
  createPlayerFighter,
  resolveSagaTurn,
} from '../utils/combatEngine'
import { playSagaVfxSound } from '../utils/sound'
import {
  applyMissionVictory,
  buyDojoUpgrade,
  setProfileElements,
  submitSagaLeaderboard,
} from '../utils/storage'
import { SagaBattleStage } from './SagaBattleStage'

interface SagaMissionHubProps {
  onOpenLeaderboard: (cat: SagaLeaderboardCategory) => void
}

const ELEMENT_LIST: SagaElement[] = ['fire', 'lightning', 'wind', 'water', 'earth']

export function SagaMissionHub({ onOpenLeaderboard }: SagaMissionHubProps) {
  const { avatar, isMuted, sagaProfile, setSagaProfile } = usePlatform()
  const avatarMeta = getAvatarMeta(avatar)

  const [activeMission, setActiveMission] = useState<SagaMission | null>(null)
  const [player, setPlayer] = useState<SagaFighter | null>(null)
  const [boss, setBoss] = useState<SagaFighter | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [turnNumber, setTurnNumber] = useState(1)
  const [lastEvent, setLastEvent] = useState<SagaTurnEvent | null>(null)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<{
    won: boolean
    battleScore: number
    leveledUp: boolean
  } | null>(null)
  const [callsign, setCallsign] = useState(() => loadShinobiCallsign(avatarMeta.label))
  const [didPost, setDidPost] = useState(false)
  const [postedRank, setPostedRank] = useState<number | null>(null)

  const aiTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current)
    }
  }, [])

  const startMission = useCallback(
    (mission: SagaMission) => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current)
      const p = createPlayerFighter({
        id: 'player',
        name: loadShinobiCallsign(avatarMeta.label),
        avatar,
        profile: sagaProfile,
      })
      const b = createBossFighter(mission)
      const firstId = p.agility >= b.agility ? p.id : b.id

      setActiveMission(mission)
      setPlayer(p)
      setBoss(b)
      setActiveId(firstId)
      setTurnNumber(1)
      setLastEvent(null)
      setBusy(false)
      setOutcome(null)
      setDidPost(false)
      setPostedRank(null)

      if (firstId === b.id) {
        setBusy(true)
        aiTimerRef.current = window.setTimeout(() => {
          const move = chooseBossMove(b)
          const res = resolveSagaTurn({ actor: b, target: p, moveId: move })
          playSagaVfxSound(isMuted, res.event.vfx)
          setBoss(res.actor)
          setPlayer(res.target)
          setLastEvent(res.event)
          setTurnNumber(2)
          setActiveId(res.target.hp > 0 ? p.id : null)
          setBusy(false)
          if (res.target.hp <= 0) {
            setOutcome({ won: false, battleScore: 0, leveledUp: false })
          }
        }, 620)
      }
    },
    [avatar, avatarMeta.label, sagaProfile, isMuted],
  )

  const finishBattle = useCallback(
    (won: boolean, finalPlayer: SagaFighter, mission: SagaMission, turns: number) => {
      const score = computeBattleScore({
        player: finalPlayer,
        enemyLevel: mission.level,
        turns,
        won,
      })
      if (won) {
        const res = applyMissionVictory(sagaProfile, mission, score)
        setSagaProfile(res.profile)
        setCallsign(loadShinobiCallsign(avatarMeta.label))
        setOutcome({ won: true, battleScore: score, leveledUp: res.leveledUp })
      } else {
        setOutcome({ won: false, battleScore: 0, leveledUp: false })
      }
    },
    [sagaProfile, setSagaProfile, avatarMeta.label],
  )

  const handlePlayerMove = useCallback(
    (moveId: string) => {
      if (!activeMission || !player || !boss || busy || outcome || activeId !== player.id) return
      setBusy(true)
      const res = resolveSagaTurn({ actor: player, target: boss, moveId })
      playSagaVfxSound(isMuted, res.event.vfx)
      setPlayer(res.actor)
      setBoss(res.target)
      setLastEvent(res.event)

      if (res.target.hp <= 0) {
        setActiveId(null)
        setBusy(false)
        finishBattle(true, res.actor, activeMission, turnNumber)
        return
      }
      if (res.actor.hp <= 0) {
        setActiveId(null)
        setBusy(false)
        finishBattle(false, res.actor, activeMission, turnNumber)
        return
      }

      const nextTurn = turnNumber + 1
      setTurnNumber(nextTurn)
      setActiveId(res.target.id)

      // Schedule Boss AI counter-turn cleanly
      const currentBoss = res.target
      const currentPlayer = res.actor
      aiTimerRef.current = window.setTimeout(() => {
        const bossMove = chooseBossMove(currentBoss)
        const bossRes = resolveSagaTurn({
          actor: currentBoss,
          target: currentPlayer,
          moveId: bossMove,
        })
        playSagaVfxSound(isMuted, bossRes.event.vfx)
        setBoss(bossRes.actor)
        setPlayer(bossRes.target)
        setLastEvent(bossRes.event)

        if (bossRes.target.hp <= 0) {
          setActiveId(null)
          setBusy(false)
          finishBattle(false, bossRes.target, activeMission, nextTurn)
          return
        }
        if (bossRes.actor.hp <= 0) {
          setActiveId(null)
          setBusy(false)
          finishBattle(true, bossRes.target, activeMission, nextTurn)
          return
        }

        setTurnNumber(nextTurn + 1)
        setActiveId(bossRes.target.id)
        setBusy(false)
      }, 720)
    },
    [activeMission, player, boss, busy, outcome, activeId, isMuted, turnNumber, finishBattle],
  )

  const handlePostVictory = async () => {
    if (!outcome?.won || didPost) return
    const res = await submitSagaLeaderboard({
      category: 'boss',
      playerName: callsign.trim() || avatarMeta.label,
      avatar,
      profile: sagaProfile,
      scoreOverride: outcome.battleScore,
    })
    // Also refresh Power Rank board silently
    void submitSagaLeaderboard({
      category: 'power',
      playerName: callsign.trim() || avatarMeta.label,
      avatar,
      profile: sagaProfile,
    })
    setDidPost(res.ok)
    setPostedRank(res.rank)
  }

  // ── ACTIVE BATTLE SCREEN ──
  if (activeMission && player && boss) {
    const missionIdx = SAGA_MISSIONS.findIndex((m) => m.id === activeMission.id)
    const nextMission = SAGA_MISSIONS[missionIdx + 1] ?? null

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current)
              setActiveMission(null)
            }}
            className="inline-flex items-center gap-1.5 border-2 border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/[0.06] hover:border-orange-500 px-3 py-1 font-mono text-[11px] font-bold uppercase text-slate-800 dark:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>MISSIONS</span>
          </button>

          <span className="font-mono text-xs font-black uppercase tracking-wider text-orange-600 dark:text-amber-300">
            {activeMission.rank}-RANK · {activeMission.title}
          </span>
        </div>

        <SagaBattleStage
          leftFighter={player}
          rightFighter={boss}
          activePlayerId={activeId}
          myPlayerId={player.id}
          turnNumber={turnNumber}
          arenaTheme={activeMission.arenaTheme}
          lastEvent={lastEvent}
          busy={busy}
          onSelectMove={handlePlayerMove}
          overlay={
            outcome ? (
              <div className="absolute inset-0 z-30 bg-slate-950/88 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
                <div className="w-full max-w-md space-y-3.5">
                  <div className="space-y-1">
                    {outcome.leveledUp && (
                      <span className="inline-block bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5">
                        LEVEL UP! LV.{sagaProfile.level}
                      </span>
                    )}
                    <h2
                      className={`font-naruto text-5xl tracking-wider leading-none ${
                        outcome.won ? 'text-amber-300' : 'text-red-400'
                      }`}
                    >
                      {outcome.won ? 'VICTORY!!' : 'DEFEATED'}
                    </h2>
                    {outcome.won && (
                      <p className="font-mono text-xs font-bold text-emerald-300">
                        +{activeMission.xpReward} XP · +{activeMission.ryoReward} RYO · {outcome.battleScore} PTS
                      </p>
                    )}
                  </div>

                  {outcome.won && (
                    <div className="border border-amber-400/50 bg-amber-500/10 p-2.5">
                      {didPost ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black text-amber-300">
                            <Trophy className="h-4 w-4" />
                            {postedRank ? `RANK #${postedRank} POSTED!` : 'POSTED!'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenLeaderboard('boss')}
                            className="bg-amber-400 text-slate-950 px-3 py-1 font-mono text-[10px] font-black uppercase cursor-pointer"
                          >
                            BOARD →
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            void handlePostVictory()
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={callsign}
                            onChange={(e) => setCallsign(e.target.value)}
                            maxLength={16}
                            placeholder="Shinobi name"
                            className="min-w-0 flex-1 bg-black/60 border border-white/25 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 bg-amber-400 text-slate-950 font-black px-3.5 py-1.5 text-xs uppercase cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>POST</span>
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startMission(activeMission)}
                      className="inline-flex items-center gap-1.5 border-2 border-white/25 bg-white/10 hover:bg-white/20 text-white px-4 py-2 font-naruto text-xl tracking-wider cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>REMATCH</span>
                    </button>
                    {outcome.won && nextMission && (
                      <button
                        type="button"
                        onClick={() => startMission(nextMission)}
                        className="inline-flex items-center gap-1.5 border-2 border-amber-300 bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 px-5 py-2 font-naruto text-xl tracking-wider cursor-pointer"
                      >
                        <Swords className="h-4 w-4" />
                        <span>NEXT: {nextMission.rank}-RANK</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveMission(null)}
                      className="inline-flex items-center gap-1.5 border-2 border-white/25 bg-slate-900 text-white px-4 py-2 font-naruto text-xl tracking-wider cursor-pointer"
                    >
                      <span>DOJO</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : null
          }
        />
      </div>
    )
  }

  // ── NINJA SAGA DOJO + MISSION BOARD ──
  const stats = computeProfileStats(sagaProfile)
  const xpNeed = xpForNextLevel(sagaProfile.level)
  const xpPct = Math.min(100, Math.round((sagaProfile.xp / Math.max(1, xpNeed)) * 100))

  const handleUpgrade = (kind: 'weapon' | 'vessel' | 'boots') => {
    const next = buyDojoUpgrade(sagaProfile, kind)
    if (next) setSagaProfile(next)
  }

  return (
    <div className="space-y-5">
      {/* Compact Character Sheet + Elements + Ryo Upgrades */}
      <div className="border-2 border-slate-950/20 dark:border-amber-400/30 bg-white/88 dark:bg-[#130d1e]/88 backdrop-blur-md p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ShinobiAvatar avatar={avatar} size="md" sharp />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-naruto text-3xl text-slate-950 dark:text-white leading-none">
                  LV.{sagaProfile.level} SHINOBI
                </span>
                <span className="inline-flex items-center gap-1 bg-amber-400/20 border border-amber-400/50 px-2 py-0.5 font-mono text-[11px] font-black text-amber-700 dark:text-amber-300">
                  <Coins className="h-3 w-3" />
                  {sagaProfile.ryo} RYO
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="w-36 h-2 bg-slate-900/15 dark:bg-white/10 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-orange-500 to-amber-400" style={{ width: `${xpPct}%` }} />
                </div>
                <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  XP {sagaProfile.xp}/{xpNeed}
                </span>
              </div>
            </div>
          </div>

          {/* Core Stats Pills */}
          <div className="flex flex-wrap gap-2 font-mono text-[11px] font-black">
            <span className="border border-slate-900/15 dark:border-white/15 px-2.5 py-1 text-emerald-600 dark:text-emerald-400">
              HP {stats.maxHp}
            </span>
            <span className="border border-slate-900/15 dark:border-white/15 px-2.5 py-1 text-sky-600 dark:text-cyan-300">
              CP {stats.maxCp}
            </span>
            <span className="border border-slate-900/15 dark:border-white/15 px-2.5 py-1 text-orange-600 dark:text-orange-400">
              ATK {stats.atk}
            </span>
            <span className="border border-slate-900/15 dark:border-white/15 px-2.5 py-1 text-amber-600 dark:text-amber-300">
              PWR {stats.powerRating}
            </span>
          </div>
        </div>

        {/* Element Selector + Dojo Ryo Upgrades */}
        <div className="grid lg:grid-cols-2 gap-4 pt-3 border-t border-slate-900/10 dark:border-white/10">
          <div className="space-y-2">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2 ELEMENTS (4 JUTSU LOADOUT)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ELEMENT_LIST.map((elId) => {
                const el = SAGA_ELEMENTS[elId]
                const isPrim = sagaProfile.primaryElement === elId
                const isSec = sagaProfile.secondaryElement === elId
                return (
                  <button
                    key={elId}
                    type="button"
                    onClick={() => {
                      if (isPrim) return
                      const next = setProfileElements(
                        sagaProfile,
                        elId,
                        sagaProfile.primaryElement,
                      )
                      setSagaProfile(next)
                    }}
                    className={`inline-flex items-center gap-1 border-2 px-2.5 py-1 font-mono text-[10px] font-black uppercase cursor-pointer transition-all ${
                      isPrim
                        ? 'border-slate-950 dark:border-amber-300 bg-amber-400 text-slate-950'
                        : isSec
                          ? 'border-orange-500/70 bg-orange-500/20 text-orange-700 dark:text-orange-300'
                          : 'border-slate-900/15 dark:border-white/15 text-slate-600 dark:text-slate-400 hover:border-amber-400'
                    }`}
                  >
                    <span>{el.jp}</span>
                    <span>{el.label}</span>
                    {isPrim && <span>★</span>}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              DOJO UPGRADES (SPEND RYO)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { kind: 'weapon', label: 'KATANA', rank: sagaProfile.weaponUpgrade, icon: Flame, stat: '+ATK' },
                  { kind: 'vessel', label: 'VESSEL', rank: sagaProfile.vesselUpgrade, icon: Shield, stat: '+HP/CP' },
                  { kind: 'boots', label: 'BOOTS', rank: sagaProfile.bootsUpgrade, icon: Zap, stat: '+AGI' },
                ] as const
              ).map((up) => {
                const cost = upgradeCost(up.rank)
                const canBuy = up.rank < 10 && sagaProfile.ryo >= cost
                const Icon = up.icon
                return (
                  <button
                    key={up.kind}
                    type="button"
                    disabled={!canBuy}
                    onClick={() => handleUpgrade(up.kind)}
                    className={`border-2 px-2 py-1.5 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      canBuy
                        ? 'border-amber-400/70 bg-amber-400/12 hover:bg-amber-400 hover:text-slate-950 text-slate-900 dark:text-white'
                        : 'border-slate-900/15 dark:border-white/12 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] font-black">
                      <span className="inline-flex items-center gap-1">
                        <Icon className="h-3 w-3" />
                        {up.label}
                      </span>
                      <span>+{up.rank}</span>
                    </div>
                    <div className="font-mono text-[9px] font-bold opacity-80 mt-0.5">
                      {up.rank >= 10 ? 'MAX' : `${cost} ¥ · ${up.stat}`}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Equipped 4-Jutsu + Secret Ougi Strip */}
        <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-400/50 bg-gradient-to-r from-red-600/15 via-amber-500/15 to-transparent px-3 py-1.5">
            <span className="font-mono text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-300">
              秘奥義 [R] · {SAGA_ULTIMATES[sagaProfile.primaryElement].jp}{' '}
              <span className="text-slate-900 dark:text-white">
                {SAGA_ULTIMATES[sagaProfile.primaryElement].name}
              </span>
            </span>
            <span className="font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300">
              {SAGA_ULTIMATES[sagaProfile.primaryElement].effectLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {getLoadoutSkillIds(sagaProfile.primaryElement, sagaProfile.secondaryElement).map(
              (skillId, idx) => {
                const j = SAGA_JUTSU_BY_ID[skillId]
                if (!j) return null
                const el = SAGA_ELEMENTS[j.element]
                return (
                  <div
                    key={skillId}
                    className="border border-slate-900/15 dark:border-white/12 bg-slate-900/[0.03] dark:bg-white/[0.03] px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-mono text-[9px] font-black px-1 border ${el.badgeClass}`}>
                        [{idx + 1}] {el.jp}
                      </span>
                      <span className="font-mono text-[9px] font-bold text-sky-600 dark:text-cyan-300">
                        {j.cpCost} CP · CD {j.cooldown}
                      </span>
                    </div>
                    <p className="font-naruto text-lg text-slate-950 dark:text-white leading-tight mt-1 truncate">
                      {j.name}
                    </p>
                    <p className="font-mono text-[9px] font-bold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                      {j.effectLabel}
                    </p>
                  </div>
                )
              },
            )}
          </div>
        </div>
      </div>

      {/* 6 Escalating Ninja Saga Mission Bosses */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {SAGA_MISSIONS.map((mission) => {
          const cleared = sagaProfile.missionsCleared.includes(mission.id)
          const el = SAGA_ELEMENTS[mission.primaryElement]
          return (
            <button
              key={mission.id}
              type="button"
              onClick={() => startMission(mission)}
              className="group text-left border-2 border-slate-950/20 dark:border-white/15 hover:border-orange-500 dark:hover:border-amber-400 bg-white/88 dark:bg-[#130d1e]/88 p-4 transition-all hover:-translate-y-0.5 cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[10px] font-black uppercase px-2 py-0.5 border ${
                    mission.rank === 'KAGE' || mission.rank === 'S'
                      ? 'border-red-500 bg-red-600 text-white'
                      : 'border-slate-950 dark:border-amber-300 bg-amber-400 text-slate-950'
                  }`}
                >
                  {mission.rank}-RANK
                </span>
                <div className="flex items-center gap-1.5">
                  <span className={`font-mono text-[9px] font-black px-1.5 py-0.5 border ${el.badgeClass}`}>
                    {el.jp} LV.{mission.level}
                  </span>
                  {cleared && (
                    <span className="inline-flex h-5 w-5 items-center justify-center bg-emerald-500 text-slate-950">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ShinobiAvatar avatar={mission.bossAvatar} size="md" sharp />
                <div className="min-w-0">
                  <h3 className="font-naruto text-2xl text-slate-950 dark:text-white leading-none truncate">
                    {mission.bossName}
                  </h3>
                  <p className="font-mono text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mt-1">
                    {mission.title}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-900/10 dark:border-white/10 font-mono text-[10px] font-black">
                <span className="text-emerald-600 dark:text-emerald-400">
                  +{mission.xpReward} XP · +{mission.ryoReward} ¥
                </span>
                <span className="text-orange-600 dark:text-amber-300 group-hover:translate-x-0.5 transition-transform">
                  FIGHT →
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
