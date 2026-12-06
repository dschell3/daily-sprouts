import assert from 'node:assert/strict'
import {test} from 'node:test'
import {type Commenter, shareResult} from './share.ts'
import {fakeStore} from './stats.test.ts'
import {recordResult} from './stats.ts'

type Submitted = {
  id: string
  text: string
  runAs: 'USER' | 'APP'
  sticky: boolean
}

/** A fake Reddit that remembers what was posted. */
export function fakeCommenter(): Commenter & {posted: Submitted[]} {
  const posted: Submitted[] = []
  return {
    posted,
    async submit(opts, sticky = false) {
      posted.push({...opts, sticky})
      const id = `t1_${posted.length}`
      return {id, url: `https://reddit.com/c/${id}`}
    },
  }
}

const req = {postId: 't3_post', userId: 't2_a', day: 3, note: ''}

test('a score-only share replies to one pinned prompt, made once by the app', async () => {
  const store = fakeStore()
  const reddit = fakeCommenter()
  assert.deepEqual(await shareResult(store, reddit, req), {
    error: 'Finish a game first.',
    status: 400,
  })
  await recordResult(store, 3, 't2_a', {winner: 1, moves: 7})
  const rsp = await shareResult(store, reddit, req)
  assert.deepEqual(rsp, {url: 'https://reddit.com/c/t1_2'})
  assert.equal(reddit.posted.length, 2)
  assert.deepEqual(reddit.posted[0], {
    id: 't3_post',
    text: reddit.posted[0]?.text,
    runAs: 'APP',
    sticky: true,
  })
  assert.deepEqual(reddit.posted[1], {
    id: 't1_1',
    text: 'Daily Sprouts #3 (Torus · 3 seeds): I beat the computer in 7 moves.',
    runAs: 'USER',
    sticky: false,
  })
  // Once a day.
  assert.deepEqual(await shareResult(store, reddit, req), {
    error: 'You already shared today’s result.',
    status: 409,
  })
  // Another Redditor reuses the prompt.
  await recordResult(store, 3, 't2_b', {winner: 2, moves: 8})
  await shareResult(store, reddit, {...req, userId: 't2_b'})
  assert.equal(reddit.posted.length, 3)
  assert.equal(reddit.posted[2]?.id, 't1_1')
  assert.match(reddit.posted[2]?.text ?? '', /The computer beat me in 8 moves/)
})

test('a share with a note is a top-level comment of the user\u2019s own', async () => {
  const store = fakeStore()
  const reddit = fakeCommenter()
  await recordResult(store, 2, 't2_a', {winner: 1, moves: 5})
  await recordResult(store, 3, 't2_a', {winner: 1, moves: 7})
  await shareResult(store, reddit, {...req, note: 'Loops are the trick.'})
  assert.equal(reddit.posted.length, 1)
  assert.deepEqual(reddit.posted[0], {
    id: 't3_post',
    text: 'Daily Sprouts #3 (Torus · 3 seeds): I beat the computer in 7 moves. 2 days in a row.\n\nLoops are the trick.',
    runAs: 'USER',
    sticky: false,
  })
})

test('a failed post can be tried again', async () => {
  const store = fakeStore()
  await recordResult(store, 3, 't2_a', {winner: 1, moves: 7})
  const broken: Commenter = {
    async submit() {
      throw new Error('reddit down')
    },
  }
  await assert.rejects(shareResult(store, broken, req), /reddit down/)
  const reddit = fakeCommenter()
  assert.deepEqual(await shareResult(store, reddit, req), {
    url: 'https://reddit.com/c/t1_2',
  })
})
