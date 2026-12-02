import type {
  ConcreteTypoCategory,
  TypoCategory,
  TypoDifficulty,
  TypoPassage,
} from '../types/typo.ts'

export const TYPO_DIFFICULTIES: {
  id: TypoDifficulty
  code: string
  rank: string
  jp: string
  label: string
  hint: string
}[] = [
  {
    id: 'easy',
    code: '01',
    rank: 'GENIN',
    jp: '下忍',
    label: 'Easy',
    hint: 'Short & crisp sentences',
  },
  {
    id: 'medium',
    code: '02',
    rank: 'CHUNIN',
    jp: '中忍',
    label: 'Medium',
    hint: 'Longer tactical paragraphs',
  },
  {
    id: 'hard',
    code: '03',
    rank: 'JONIN',
    jp: '上忍',
    label: 'Hard',
    hint: 'Long high-precision scrolls',
  },
]

export const TYPO_CATEGORIES: {
  id: TypoCategory
  label: string
  jp: string
}[] = [
  { id: 'shinobi', label: 'Shinobi & Ninja', jp: '忍道' },
  { id: 'anime', label: 'Anime', jp: 'アニメ' },
  { id: 'japanese-culture', label: 'Japanese Culture', jp: '和風' },
  { id: 'technology', label: 'Technology', jp: '技術' },
  { id: 'general', label: 'General Knowledge', jp: '知識' },
  { id: 'random', label: 'Random', jp: '無作為' },
]

/**
 * All passages strictly use standard typable ASCII characters (no curly quotes or em-dashes).
 */
export const TYPO_PASSAGES: TypoPassage[] = [
  // ======================== SHINOBI & NINJA ========================
  {
    id: 'shinobi-easy-1',
    category: 'shinobi',
    difficulty: 'easy',
    title: 'Silent Footsteps',
    text: 'A true shinobi moves across rooftops without making a single sound beneath the pale moon.',
  },
  {
    id: 'shinobi-easy-2',
    category: 'shinobi',
    difficulty: 'easy',
    title: 'Kunai Focus',
    text: 'Steady breathing and sharp eyes turn every kunai throw into a clean strike on target.',
  },
  {
    id: 'shinobi-medium-1',
    category: 'shinobi',
    difficulty: 'medium',
    title: 'Shadow Clone Discipline',
    text: 'Mastering the shadow clone technique requires balance, patience, and exact chakra control. When your mind stays calm under pressure, even the fastest rival cannot break your rhythm.',
  },
  {
    id: 'shinobi-medium-2',
    category: 'shinobi',
    difficulty: 'medium',
    title: 'Scroll of the Hidden Leaf',
    text: 'Every ninja carries a secret scroll filled with hand seals, escape routes, and field notes. Speed matters in combat, yet one careless error can reveal your hiding spot in an instant.',
  },
  {
    id: 'shinobi-hard-1',
    category: 'shinobi',
    difficulty: 'hard',
    title: 'Midnight Infiltration',
    text: 'Beneath the crimson moonlight, four elite shinobi raced along the cedar ridge toward the fortress gate. Each warrior balanced raw velocity against razor-sharp accuracy: one slipped boot on wet slate would trigger the perimeter bells, alert the samurai watchtower, and turn a silent mission into a fierce battle.',
  },
  {
    id: 'shinobi-hard-2',
    category: 'shinobi',
    difficulty: 'hard',
    title: 'Path of the Kage',
    text: 'Becoming a village leader is never decided by brute strength alone. True mastery comes from thousands of quiet training hours, disciplined focus during chaos, and unwavering loyalty to your squad. When the countdown hits zero, breathe once, lock your gaze ahead, and let every keystroke strike like lightning.',
  },

  // ======================== ANIME ========================
  {
    id: 'anime-easy-1',
    category: 'anime',
    difficulty: 'easy',
    title: 'Opening Arc',
    text: 'Every legendary anime rival starts as an underdog who refuses to quit after defeat.',
  },
  {
    id: 'anime-easy-2',
    category: 'anime',
    difficulty: 'easy',
    title: 'Tournament Finals',
    text: 'The stadium falls silent as two fighters power up before the final round begins.',
  },
  {
    id: 'anime-medium-1',
    category: 'anime',
    difficulty: 'medium',
    title: 'Spirit of Shonen',
    text: 'Classic shonen tournaments prove that grit and clever strategy beat raw talent every time. When the theme song swells in the background, heroes push past exhaustion to unlock a brand new move.',
  },
  {
    id: 'anime-medium-2',
    category: 'anime',
    difficulty: 'medium',
    title: 'Sakura Petals at Dusk',
    text: 'Across rooftop duels and midnight ramen stands, anime storytelling turns small moments of friendship into unforgettable memories that stay with viewers long after the final credits roll.',
  },
  {
    id: 'anime-hard-1',
    category: 'anime',
    difficulty: 'hard',
    title: 'Frame by Frame Mastery',
    text: 'Behind every breathtaking sakuga battle sequence stands a team of key animators sketching hundreds of dynamic poses by hand. Smear frames, dramatic camera sweeps, and stark ink shadows transform ink and paper into kinetic energy that makes an entire audience hold its breath.',
  },
  {
    id: 'anime-hard-2',
    category: 'anime',
    difficulty: 'hard',
    title: 'Rivalry Beneath the Moon',
    text: 'From quiet training montages in misty mountains to high-stakes arena clashes watched by thousands, the greatest anime rivalries push both characters to evolve. Neither warrior asks for mercy; instead, each strike becomes a silent promise to meet again at full strength.',
  },

  // ======================== JAPANESE CULTURE ========================
  {
    id: 'jp-easy-1',
    category: 'japanese-culture',
    difficulty: 'easy',
    title: 'Red Torii Gate',
    text: 'A vermilion torii gate marks the peaceful path leading toward a quiet mountain shrine.',
  },
  {
    id: 'jp-easy-2',
    category: 'japanese-culture',
    difficulty: 'easy',
    title: 'Spring Hanami',
    text: 'Families gather beneath blooming cherry trees each spring to welcome warmer breezes.',
  },
  {
    id: 'jp-medium-1',
    category: 'japanese-culture',
    difficulty: 'medium',
    title: 'Art of Calligraphy',
    text: 'Traditional brush calligraphy treats every ink stroke as a reflection of posture and clarity. Once the bamboo brush touches rice paper, there is no undo, so artists practice each line with care.',
  },
  {
    id: 'jp-medium-2',
    category: 'japanese-culture',
    difficulty: 'medium',
    title: 'Kyoto Lantern Alley',
    text: 'Wooden townhouses glow softly at dusk as paper lanterns sway along stone walkways in Kyoto. The scent of roasted green tea drifts out from quiet corners shaped by centuries of craft.',
  },
  {
    id: 'jp-hard-1',
    category: 'japanese-culture',
    difficulty: 'hard',
    title: 'Harmony of Kaizen',
    text: 'Rooted in Japanese craftsmanship, the spirit of kaizen teaches that remarkable mastery grows from tiny daily improvements. Whether forging a folded steel blade, brewing ceremonial matcha, or refining your typing precision, steady discipline outlasts sudden bursts of frantic effort.',
  },
  {
    id: 'jp-hard-2',
    category: 'japanese-culture',
    difficulty: 'hard',
    title: 'Temple Gardens in Autumn',
    text: 'When crimson maple leaves drift across raked gravel gardens in late autumn, visitors pause to notice the quiet balance between stone, moss, and shadow. Traditional Japanese architecture frames nature like a living painting, reminding every traveler to slow down and observe closely.',
  },

  // ======================== TECHNOLOGY ========================
  {
    id: 'tech-easy-1',
    category: 'technology',
    difficulty: 'easy',
    title: 'Clean Code',
    text: 'Clear variable names and small functions make modern software much easier to debug.',
  },
  {
    id: 'tech-easy-2',
    category: 'technology',
    difficulty: 'easy',
    title: 'Fast Networks',
    text: 'Fiber cables carry light pulses across oceans in fractions of a single second.',
  },
  {
    id: 'tech-medium-1',
    category: 'technology',
    difficulty: 'medium',
    title: 'Real-Time Sync',
    text: 'Multiplayer web games rely on server clocks, strict input validation, and lightweight packets so players across different cities can compete on the exact same scoreboard without lag.',
  },
  {
    id: 'tech-medium-2',
    category: 'technology',
    difficulty: 'medium',
    title: 'Browser Engines',
    text: 'Modern JavaScript engines compile hot functions on the fly while GPU pipelines render smooth sixty-frame animations, turning an ordinary browser tab into a responsive game console.',
  },
  {
    id: 'tech-hard-1',
    category: 'technology',
    difficulty: 'hard',
    title: 'Distributed Systems',
    text: 'Designing resilient cloud software means assuming networks will drop packets, clocks will drift slightly, and servers will restart without warning. By pairing stateless APIs with atomic caches, strict schema validation, and automated tests, engineers keep live apps dependable under heavy traffic.',
  },
  {
    id: 'tech-hard-2',
    category: 'technology',
    difficulty: 'hard',
    title: 'Keyboard Ergonomics',
    text: 'Touch typists build muscle memory by anchoring their index fingers on the home row keys F and J. Over time, neural pathways shift from hunting individual letters to flowing across entire words, slashing error rates while maintaining effortless speed during long coding sessions.',
  },

  // ======================== GENERAL KNOWLEDGE ========================
  {
    id: 'general-easy-1',
    category: 'general',
    difficulty: 'easy',
    title: 'Ocean Tides',
    text: 'The pull of the moon gently raises and lowers ocean tides along every coastline on Earth.',
  },
  {
    id: 'general-easy-2',
    category: 'general',
    difficulty: 'easy',
    title: 'Golden Ratio',
    text: 'Spiral patterns appear across seashells, sunflower seeds, and distant swirling galaxies.',
  },
  {
    id: 'general-medium-1',
    category: 'general',
    difficulty: 'medium',
    title: 'Speed of Light',
    text: 'Sunlight takes roughly eight minutes to travel across empty space and warm our planet. Every time you glance up at distant stars at night, you are actually peering back into ancient history.',
  },
  {
    id: 'general-medium-2',
    category: 'general',
    difficulty: 'medium',
    title: 'Memory and Practice',
    text: 'Cognitive science shows that short, focused training bursts improve recall far better than hours of distracted cramming. Active testing strengthens neural links and sharpens reaction speed.',
  },
  {
    id: 'general-hard-1',
    category: 'general',
    difficulty: 'hard',
    title: 'Navigation by the Stars',
    text: 'Long before satellites orbited the globe, skilled navigators crossed vast Pacific waters using star paths, ocean swell angles, and migratory bird flights. Their mental maps combined sharp memory with real-time observation, proving how extraordinary human pattern recognition can become.',
  },
  {
    id: 'general-hard-2',
    category: 'general',
    difficulty: 'hard',
    title: 'Architecture of Sound',
    text: 'Sound travels faster through solid wood and water than through open air because tightly packed molecules pass vibrations along with less delay. Concert hall designers measure every angle and surface texture carefully so a single whispered violin note reaches the highest balcony clearly.',
  },
]

export function getPassagesFor(
  category: TypoCategory,
  difficulty: TypoDifficulty,
): TypoPassage[] {
  return TYPO_PASSAGES.filter(
    (p) =>
      p.difficulty === difficulty &&
      (category === 'random' || p.category === (category as ConcreteTypoCategory)),
  )
}

export function pickRandomPassage(
  category: TypoCategory,
  difficulty: TypoDifficulty,
  excludeId?: string,
): TypoPassage {
  const pool = getPassagesFor(category, difficulty)
  const candidates =
    excludeId && pool.length > 1 ? pool.filter((p) => p.id !== excludeId) : pool
  const source = candidates.length > 0 ? candidates : TYPO_PASSAGES
  return source[Math.floor(Math.random() * source.length)]
}

export function getPassageById(id: string): TypoPassage | undefined {
  return TYPO_PASSAGES.find((p) => p.id === id)
}
