export type Surface = 'square' | 'torus' | 'klein'
export type Variant = 'sprouts' | 'brussels'

export type GameEnd = {
  winner: 1 | 2
  moves: number
  n: number
  surface: Surface
  variant: Variant
}

export type BoardChange = {
  surface: Surface
  spots: {x: number; y: number; deg: number}[]
  edges: {a: number; b: number; pts: {x: number; y: number}[]; breaks: number[]; player: 1 | 2}[]
}

export type SproutsOptions = {
  onEnd?: (end: GameEnd) => void
  /** After every render: the board as drawn, for read-only mirrors such as the 3D torus. */
  onChange?: (board: BoardChange) => void
  /** Daily board only: "Keep playing" after a finished game calls this instead of a replay. */
  onKeepPlaying?: () => void
  /** Daily board: the caller owns the header text; the address hash is ignored. */
  fixedBoard?: boolean
  /** Solo play: Player 2 is the computer, which plays random legal moves. */
  opponent?: 'computer'
}

export type SproutsGame = {
  /** Daily board (fixed, caller owns the header) or free play (pills and header are the game's). */
  setMode(cfg: {fixedBoard: boolean; opponent?: 'computer'}): void
  /** Set surface, seed count and/or variant, then start a new game. */
  setup(cfg: {surface?: Surface; n?: number; variant?: Variant}): void
  newGame(): void
  /** A random legal move for whoever's turn it is. False if none could be drawn. */
  computerMove(): boolean
  state(): unknown
  load(position: unknown): void
}

export function initSprouts(opts?: SproutsOptions): SproutsGame
