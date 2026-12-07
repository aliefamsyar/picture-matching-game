import type { CardItem } from '../types/game'
import { MemoryCard } from './MemoryCard'

interface CardGridProps {
  cards: CardItem[]
  cols: number
  onSelectCard?: (cardId: string) => void
  disabled?: boolean
  compact?: boolean
  forceReveal?: boolean
  peekedIds?: readonly string[]
}

function getGridClass(cols: number, compact: boolean): string {
  if (cols >= 6) {
    return compact
      ? 'grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2'
      : 'grid-cols-4 sm:grid-cols-6 gap-2 sm:gap-3'
  }
  if (cols === 5) {
    return compact
      ? 'grid-cols-4 sm:grid-cols-5 gap-1.5 sm:gap-2'
      : 'grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3'
  }
  return compact ? 'grid-cols-4 gap-1.5 sm:gap-2.5' : 'grid-cols-4 gap-2.5 sm:gap-3.5'
}

export function CardGrid({
  cards,
  cols,
  onSelectCard,
  disabled = false,
  compact = false,
  forceReveal = false,
  peekedIds = [],
}: CardGridProps) {
  return (
    <div className={`grid w-full mx-auto ${getGridClass(cols, compact)}`}>
      {cards.map((card) => (
        <MemoryCard
          key={card.id}
          card={card}
          onSelect={onSelectCard}
          disabled={disabled}
          compact={compact || cols >= 6}
          forceReveal={forceReveal}
          isPeeked={peekedIds.includes(card.id)}
        />
      ))}
    </div>
  )
}
