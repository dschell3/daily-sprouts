export type Surface = 'square' | 'torus' | 'klein'
export type Variant = 'sprouts' | 'brussels'

export type GameEnd = {
  winner: 1 | 2
  moves: number
  n: number
  surface: Surface
  variant: Variant
}

export type SproutsOptions = {
  onEnd?: (end: GameEnd) => void
  /** Daily board: the caller owns the header text; the address hash is ignored. */
  fixedBoard?: boolean
}

export type SproutsGame = {
  /** Set surface, seed count and/or variant, then start a new game. */
  setup(cfg: {surface?: Surface; n?: number; variant?: Variant}): void
  newGame(): void
  state(): unknown
  load(position: unknown): void
}

export function initSprouts(opts?: SproutsOptions): SproutsGame
