export interface HandSealSpell {
  id: string
  jutsuName: string
  jp: string
  element: 'fire' | 'lightning' | 'wind' | 'water' | 'earth'
  seals: { word: string; kanji: string }[]
}

export const HAND_SEAL_SPELLS: HandSealSpell[] = [
  {
    id: 'katon_fireball',
    jutsuName: 'FIREBALL JUTSU',
    jp: '火遁・豪火球',
    element: 'fire',
    seals: [
      { word: 'snake', kanji: '巳' },
      { word: 'ram', kanji: '未' },
      { word: 'monkey', kanji: '申' },
      { word: 'boar', kanji: '亥' },
      { word: 'horse', kanji: '午' },
      { word: 'tiger', kanji: '寅' },
    ],
  },
  {
    id: 'raiton_chidori',
    jutsuName: 'CHIDORI BLADE',
    jp: '雷遁・千鳥',
    element: 'lightning',
    seals: [
      { word: 'ox', kanji: '丑' },
      { word: 'hare', kanji: '卯' },
      { word: 'monkey', kanji: '申' },
      { word: 'dragon', kanji: '辰' },
      { word: 'rat', kanji: '子' },
      { word: 'bird', kanji: '酉' },
    ],
  },
  {
    id: 'suiton_dragon',
    jutsuName: 'WATER DRAGON',
    jp: '水遁・水龍弾',
    element: 'water',
    seals: [
      { word: 'ox', kanji: '丑' },
      { word: 'monkey', kanji: '申' },
      { word: 'hare', kanji: '卯' },
      { word: 'rat', kanji: '子' },
      { word: 'boar', kanji: '亥' },
      { word: 'bird', kanji: '酉' },
      { word: 'dragon', kanji: '辰' },
    ],
  },
  {
    id: 'kuchiyose_toad',
    jutsuName: 'SUMMON GAMABUNTA',
    jp: '口寄せの術',
    element: 'earth',
    seals: [
      { word: 'boar', kanji: '亥' },
      { word: 'dog', kanji: '戌' },
      { word: 'bird', kanji: '酉' },
      { word: 'monkey', kanji: '申' },
      { word: 'ram', kanji: '未' },
    ],
  },
  {
    id: 'futon_gale',
    jutsuName: 'WIND RASENSHURIKEN',
    jp: '風遁・螺旋手裏剣',
    element: 'wind',
    seals: [
      { word: 'tiger', kanji: '寅' },
      { word: 'hare', kanji: '卯' },
      { word: 'dog', kanji: '戌' },
      { word: 'ram', kanji: '未' },
      { word: 'dragon', kanji: '辰' },
      { word: 'snake', kanji: '巳' },
    ],
  },
]

export function buildHandSealBlitzRun(excludeId?: string): {
  id: string
  title: string
  jp: string
  seals: { word: string; kanji: string }[]
  text: string
} {
  const pool = HAND_SEAL_SPELLS.filter((s) => s.id !== excludeId)
  const first = pool[Math.floor(Math.random() * pool.length)] ?? HAND_SEAL_SPELLS[0]
  const rest = HAND_SEAL_SPELLS.filter((s) => s.id !== first.id)
  const second = rest[Math.floor(Math.random() * rest.length)] ?? HAND_SEAL_SPELLS[1]
  const combinedSeals = [...first.seals, ...second.seals]
  return {
    id: `${first.id}_${second.id}`,
    title: `${first.jutsuName} × ${second.jutsuName}`,
    jp: `${first.jp} → ${second.jp}`,
    seals: combinedSeals,
    text: combinedSeals.map((s) => s.word).join(' '),
  }
}
