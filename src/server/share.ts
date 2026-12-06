import {reddit} from '@devvit/web/server'
import type {ErrorRsp, ShareRsp} from '../shared/api.ts'
import {dateOfDay, getDailyBoard} from '../shared/daily.ts'
import {shareText} from '../shared/shareText.ts'
import {readResult, readStreak, type Store} from './stats.ts'

/** The one Reddit call sharing needs. The tests pass a fake. */
export type Commenter = {
  submit(
    opts: {id: string; text: string; runAs: 'USER' | 'APP'},
    sticky?: boolean,
  ): Promise<{id: string; url: string}>
}

export const redditCommenter: Commenter = {
  async submit(opts, sticky) {
    const c = await reddit.submitComment({
      id: opts.id as `t3_${string}`,
      text: opts.text,
      runAs: opts.runAs,
    })
    if (sticky) await c.distinguish(true)
    return {id: c.id, url: c.url}
  },
}

/** Reddit's game-score guidance: score-only comments reply to one pinned prompt. */
const PROMPT_TEXT =
  'Finished today\u2019s board? Share your result here: the game has a ' +
  '\u201cShare my result\u201d button under the win box. Add a note to post it as a ' +
  'comment of your own.'

const KEEP_SECONDS = 7 * 24 * 3600
const sharedKey = (day: number, userId: string): string =>
  `shared:${day}:${userId}`
const promptKey = (postId: string): string => `prompt:${postId}`

/**
 * Post the Redditor's recorded result for `day` as a comment on the post, on their behalf.
 * Only after they tapped the button (the client sees to that), and once per day. With a
 * note it is a top-level comment of their own; without one it replies to the pinned prompt.
 */
export async function shareResult(
  store: Store,
  commenter: Commenter,
  req: {postId: string; userId: string; day: number; note: string},
): Promise<ShareRsp | ErrorRsp> {
  const result = await readResult(store, req.day, req.userId)
  if (!result) return {error: 'Finish a game first.', status: 400}
  const key = sharedKey(req.day, req.userId)
  const set = await store.set(key, '1', {
    nx: true,
    expiration: new Date(Date.now() + KEEP_SECONDS * 1000),
  })
  if (set !== 'OK')
    return {error: 'You already shared today\u2019s result.', status: 409}

  const board = getDailyBoard(dateOfDay(req.day))
  const streak = await readStreak(store, req.day, req.userId)
  const text = shareText(board, result, streak)
  try {
    const parent = req.note
      ? req.postId
      : await promptComment(store, commenter, req.postId)
    const c = await commenter.submit({
      id: parent,
      text: req.note ? `${text}\n\n${req.note}` : text,
      runAs: 'USER',
    })
    return {url: c.url}
  } catch (err) {
    // Let them try again.
    await store.del(key)
    throw err
  }
}

/** The pinned prompt comment on this post. Made by the app the first time it is needed. */
async function promptComment(
  store: Store,
  commenter: Commenter,
  postId: string,
): Promise<string> {
  const key = promptKey(postId)
  const known = await store.get(key)
  if (known) return known
  const c = await commenter.submit(
    {id: postId, text: PROMPT_TEXT, runAs: 'APP'},
    true,
  )
  await store.set(key, c.id)
  return c.id
}
