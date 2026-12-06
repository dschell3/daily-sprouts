// Build the client and the server with esbuild and keep watching for changes.
// `devvit playtest` runs this (devvit.json → scripts.dev) and re-uploads whenever the
// outputs change. It is a Node script rather than the template's `sh -c '… & … & wait'`
// line so it also works on Windows, where there is no `sh`.
import * as esbuild from 'esbuild'

const common = {
  bundle: true,
  logLevel: 'warning',
  sourcemap: 'linked',
  target: 'es2023',
}

const client = await esbuild.context({
  ...common,
  entryPoints: ['src/client/splash.ts', 'src/client/game.ts'],
  format: 'esm',
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  outdir: 'public',
  platform: 'browser',
})

const server = await esbuild.context({
  ...common,
  entryPoints: ['src/server/index.ts'],
  format: 'cjs',
  outdir: 'dist/server',
  platform: 'node',
})

await Promise.all([client.watch(), server.watch()])
console.log('esbuild: watching src/client and src/server')

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    void Promise.all([client.dispose(), server.dispose()]).then(() =>
      process.exit(0),
    )
  })
}
