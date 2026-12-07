import { Flame, Heart, RotateCcw, Send, Swords, Trophy, Zap } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getAvatarMeta } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
import { loadShinobiCallsign } from '../../../utils/matchLeaderboard'
import type { SagaFighter, SagaLeaderboardCategory, SagaTurnEvent } from '../types/saga'
import {
  chooseBossMove,
  computeBattleScore,
  createPlayerFighter,
  createTowerEnemy,
  resolveSagaTurn,
} from '../utils/combatEngine'
import { playSagaVfxSound } from '../utils/sound'
import { applyTowerFloorVictory, submitSagaLeaderboard } from '../utils/storage'
import { SagaBattleStage } from './SagaBattleStage'

interface SagaTowerArenaProps {
  onOpenLeaderboard: (cat: SagaLeaderboardCategory) => void
}

const ARENA_THEMES = ['forest', 'mist', 'shrine', 'storm'] as const

export function SagaTowerArena({ onOpenLeaderboard }: SagaTowerArenaProps) {
  const { avatar, isMuted, sagaProfile, setSagaProfile } = usePlatform()
  const avatarMeta = getAvatarMeta(avatar)

  const [floor, setFloor] = useState(1)
  const [player, setPlayer] = useState<SagaFighter | null>(null)
  const [enemy, setEnemy] = useState<SagaFighter | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [turnNumber, setTurnNumber] = useState(1)
  const [lastEvent, setLastEvent] = useState<SagaTurnEvent | null>(null)
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<'lobby' | 'battle' | 'blessing' | 'gameover'>('lobby')
  const [totalRunScore, setTotalRunScore] = useState(0)
  const [lastReward, setLastReward] = useState<{ xp: number; ryo: number } | null>(null)
  const [callsign, setCallsign] = useState(() => loadShinobiCallsign(avatarMeta.label))
  const [didPost, setDidPost] = useState(false)
  const [postedRank, setPostedRank] = useState<number | null>(null)

  const aiTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current)
    }
  }, [])

  const launchFloor = useCallback(
    (nextFloor: number, carryPlayer?: SagaFighter) => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current)
      const p =
        carryPlayer ??
        createPlayerFighter({
          id: 'player',
          name: loadShinobiCallsign(avatarMeta.label),
          avatar,
          profile: sagaProfile,
        })
      const e = createTowerEnemy(nextFloor, sagaProfile.level)
      const firstId = p.agility >= e.agility ? p.id : e.id

      setFloor(nextFloor)
      setPlayer(p)
      setEnemy(e)
      setActiveId(firstId)
      setTurnNumber(1)
      setLastEvent(null)
      setBusy(false)
      setPhase('battle')

      if (firstId === e.id) {
        setBusy(true)
        aiTimerRef.current = window.setTimeout(() => {
          const mv = chooseBossMove(e)
          const res = resolveSagaTurn({ actor: e, target: p, moveId: mv })
          playSagaVfxSound(isMuted, res.event.vfx)
          setEnemy(res.actor)
          setPlayer(res.target)
          setLastEvent(res.event)
          setTurnNumber(2)
          setActiveId(res.target.hp > 0 ? p.id : null)
          setBusy(false)
          if (res.target.hp <= 0) setPhase('gameover')
        }, 620)
      }
    },
    [avatar, avatarMeta.label, isMuted, sagaProfile],
  )

  const startNewRun = () => {
    setTotalRunScore(0)
    setDidPost(false)
    setPostedRank(null)
    setLastReward(null)
    launchFloor(1)
  }

  const handleFloorCleared = useCallback(
    (survivingPlayer: SagaFighter, turns: number) => {
      const floorScore = computeBattleScore({
        player: survivingPlayer,
        enemyLevel: floor * 2,
        turns,
        won: true,
      })
      const nextScore = totalRunScore + floorScore
      setTotalRunScore(nextScore)
      const saved = applyTowerFloorVictory(sagaProfile, floor, nextScore)
      setSagaProfile(saved.profile)
      setLastReward({ xp: saved.xpGain, ryo: saved.ryoGain })
      setPhase('blessing')
    },
    [floor, sagaProfile, setSagaProfile, totalRunScore],
  )

  const handleSelectBlessing = (kind: 'vitality' | 'fury' | 'chakra') => {
    if (!player) return
    const nextP: SagaFighter = {
      ...player,
      statuses: [],
      cooldowns: {},
    }
    if (kind === 'vitality') {
      nextP.maxHp = Math.round(nextP.maxHp * 1.12)
      nextP.hp = Math.min(nextP.maxHp, nextP.hp + Math.round(nextP.maxHp * 0.42))
      nextP.cp = Math.min(nextP.maxCp, nextP.cp + Math.round(nextP.maxCp * 0.35))
    } else if (kind === 'fury') {
      nextP.atk = Math.round(nextP.atk * 1.16)
      nextP.ougi = Math.min(100, nextP.ougi + 35)
      nextP.summonUsed = false
    } else {
      nextP.cp = nextP.maxCp
      nextP.healScrolls = Math.min(3, nextP.healScrolls + 1)
      nextP.ougi = Math.min(100, nextP.ougi + 25)
    }
    launchFloor(floor + 1, nextP)
  }

  const handlePlayerMove = useCallback(
    (moveId: string) => {
      if (phase !== 'battle' || !player || !enemy || busy || activeId !== player.id) return
      setBusy(true)
      const res = resolveSagaTurn({ actor: player, target: enemy, moveId })
      playSagaVfxSound(isMuted, res.event.vfx)
      setPlayer(res.actor)
      setEnemy(res.target)
      setLastEvent(res.event)

      if (res.target.hp <= 0) {
        setActiveId(null)
        setBusy(false)
        handleFloorCleared(res.actor, turnNumber)
        return
      }
      if (res.actor.hp <= 0) {
        setActiveId(null)
        setBusy(false)
        setPhase('gameover')
        return
      }

      const nextTurn = turnNumber + 1
      setTurnNumber(nextTurn)
      setActiveId(res.target.id)

      const currEnemy = res.target
      const currPlayer = res.actor
      aiTimerRef.current = window.setTimeout(() => {
        const mv = chooseBossMove(currEnemy)
        const bossRes = resolveSagaTurn({ actor: currEnemy, target: currPlayer, moveId: mv })
        playSagaVfxSound(isMuted, bossRes.event.vfx)
        setEnemy(bossRes.actor)
        setPlayer(bossRes.target)
        setLastEvent(bossRes.event)

        if (bossRes.target.hp <= 0) {
          setActiveId(null)
          setBusy(false)
          setPhase('gameover')
          return
        }
        if (bossRes.actor.hp <= 0) {
          setActiveId(null)
          setBusy(false)
          handleFloorCleared(bossRes.target, nextTurn)
          return
        }

        setTurnNumber(nextTurn + 1)
        setActiveId(bossRes.target.id)
        setBusy(false)
      }, 700)
    },
    [activeId, busy, enemy, handleFloorCleared, isMuted, phase, player, turnNumber],
  )

  const handlePostRun = async (e: React.FormEvent) => {
    e.preventDefault()
    if (didPost || totalRunScore <= 0) return
    const res = await submitSagaLeaderboard({
      category: 'boss',
      playerName: callsign.trim() || avatarMeta.label,
      avatar,
      profile: sagaProfile,
      scoreOverride: totalRunScore,
    })
    setDidPost(res.ok)
    setPostedRank(res.rank)
  }

  if (phase === 'lobby' || !player || !enemy) {
    return (
      <section className="rounded-3xl border-2 border-slate-950/20 dark:border-amber-400/35 bg-white/90 dark:bg-[#130d1e]/90 backdrop-blur-md p-6 sm:p-8 text-center space-y-5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.45)]">
        <div className="inline-flex items-center gap-2 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/50 px-3.5 py-1 font-mono text-[10px] font-black uppercase tracking-[0.2em] text-fuchsia-600 dark:text-fuchsia-300">
          無限忍塔 · ROGUELITE GAUNTLET
        </div>
        <h2 className="font-naruto text-5xl text-slate-950 dark:text-white leading-none">
          ENDLESS SURVIVAL TOWER
        </h2>
        <p className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          Climb infinite floors, pick Sage Blessings after every KO, and stack Ryo & XP.
        </p>

        <div className="inline-flex items-center gap-6 rounded-2xl border border-slate-900/12 dark:border-white/12 bg-slate-900/[0.03] dark:bg-black/25 px-6 py-3 font-mono text-xs font-black">
          <span>
            BEST FLOOR:{' '}
            <strong className="font-naruto text-2xl text-fuchsia-500 dark:text-fuchsia-300 ml-1">
              F{sagaProfile.bestTowerFloor ?? 0}
            </strong>
          </span>
          <span>
            YOUR LEVEL:{' '}
            <strong className="font-naruto text-2xl text-amber-500 ml-1">
              LV.{sagaProfile.level}
            </strong>
          </span>
        </div>

        <div>
          <button
            type="button"
            onClick={startNewRun}
            className="inline-flex items-center gap-2 rounded-full border-2 border-slate-950 dark:border-amber-300 bg-gradient-to-r from-orange-500 via-red-600 to-fuchsia-600 text-white px-8 py-3.5 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] hover:brightness-110 cursor-pointer"
          >
            <Swords className="h-5 w-5" />
            <span>ENTER FLOOR 1</span>
          </button>
        </div>
      </section>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-full border border-slate-900/15 dark:border-white/15 bg-white/80 dark:bg-[#130d1e]/85 px-4 py-1.5 font-mono text-xs font-black uppercase">
        <span className="text-fuchsia-600 dark:text-fuchsia-300">
          SURVIVAL TOWER · FLOOR {floor} (BEST F{sagaProfile.bestTowerFloor ?? 0})
        </span>
        <span className="text-amber-600 dark:text-amber-300">{totalRunScore} PTS</span>
      </div>

      <SagaBattleStage
        leftFighter={player}
        rightFighter={enemy}
        activePlayerId={activeId}
        myPlayerId={player.id}
        turnNumber={turnNumber}
        arenaTheme={ARENA_THEMES[(floor - 1) % ARENA_THEMES.length]}
        lastEvent={lastEvent}
        busy={busy}
        onSelectMove={handlePlayerMove}
        overlay={
          phase === 'blessing' ? (
            <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
              <div className="w-full max-w-xl space-y-4">
                <div>
                  <span className="inline-block rounded-full bg-emerald-400 text-slate-950 font-mono text-[10px] font-black uppercase px-3 py-0.5">
                    FLOOR {floor} CLEARED · +{lastReward?.xp ?? 0} XP · +{lastReward?.ryo ?? 0} ¥
                  </span>
                  <h3 className="font-naruto text-4xl text-amber-300 mt-1.5 leading-none">
                    PICK A SAGE BLESSING
                  </h3>
                </div>

                <div className="grid sm:grid-cols-3 gap-2.5 text-left">
                  <button
                    type="button"
                    onClick={() => handleSelectBlessing('vitality')}
                    className="rounded-2xl border-2 border-emerald-400/70 bg-emerald-500/15 hover:bg-emerald-500/30 p-3.5 space-y-1 cursor-pointer"
                  >
                    <Heart className="h-5 w-5 text-emerald-300" />
                    <p className="font-naruto text-xl text-white leading-none">SAGE VITALITY</p>
                    <p className="font-mono text-[10px] font-bold text-emerald-200">
                      +42% Heal · +12% Max HP
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectBlessing('fury')}
                    className="rounded-2xl border-2 border-orange-400/70 bg-orange-500/15 hover:bg-orange-500/30 p-3.5 space-y-1 cursor-pointer"
                  >
                    <Flame className="h-5 w-5 text-orange-300" />
                    <p className="font-naruto text-xl text-white leading-none">SUSANOO EDGE</p>
                    <p className="font-mono text-[10px] font-bold text-orange-200">
                      +16% ATK · Refresh Summon
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectBlessing('chakra')}
                    className="rounded-2xl border-2 border-cyan-400/70 bg-cyan-500/15 hover:bg-cyan-500/30 p-3.5 space-y-1 cursor-pointer"
                  >
                    <Zap className="h-5 w-5 text-cyan-300" />
                    <p className="font-naruto text-xl text-white leading-none">CHAKRA SURGE</p>
                    <p className="font-mono text-[10px] font-bold text-cyan-200">
                      100% CP · +1 Heal Scroll
                    </p>
                  </button>
                </div>
              </div>
            </div>
          ) : phase === 'gameover' ? (
            <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
              <div className="w-full max-w-md space-y-4">
                <div>
                  <span className="inline-block rounded-full bg-fuchsia-500 text-white font-mono text-[10px] font-black uppercase px-3 py-0.5">
                    REACHED FLOOR {floor}
                  </span>
                  <h3 className="font-naruto text-5xl text-amber-300 mt-1.5 leading-none">
                    TOWER RUN COMPLETE
                  </h3>
                  <p className="font-mono text-xs font-bold text-slate-300 mt-1">
                    SCORE: {totalRunScore} PTS · BEST: F{sagaProfile.bestTowerFloor ?? 0}
                  </p>
                </div>

                {totalRunScore > 0 && (
                  <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 p-2.5">
                    {didPost ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black text-amber-300">
                          <Trophy className="h-4 w-4" />
                          {postedRank ? `RANK #${postedRank} POSTED!` : 'POSTED!'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenLeaderboard('boss')}
                          className="rounded-full bg-amber-400 text-slate-950 px-3 py-1 font-mono text-[10px] font-black uppercase cursor-pointer"
                        >
                          BOARD →
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handlePostRun} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={callsign}
                          onChange={(e) => setCallsign(e.target.value)}
                          maxLength={16}
                          placeholder="Shinobi callsign"
                          className="min-w-0 flex-1 rounded-full bg-black/60 border border-white/25 px-3.5 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 font-black px-4 py-1.5 text-xs uppercase cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>POST</span>
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={startNewRun}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-orange-500 text-slate-950 px-6 py-2 font-naruto text-xl tracking-wider cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>CLIMB AGAIN</span>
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
