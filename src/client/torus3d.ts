// A read-only 3D mirror of the board on torus days: the garden bed wrapped onto a donut, with
// the seeds and vines where they are on the board. Loaded on demand (three.js is big), and only
// animated while its fold is open and the page is visible. After every move the donut turns to
// face the newest vine; a drag spins it by hand.
import * as THREE from 'three'
import {B, pieces, torusPoint} from '../shared/torusMap.ts'

export type Pt = {x: number; y: number}
export type BoardState = {
  surface: string
  spots: {x: number; y: number}[]
  edges: {pts: Pt[]; breaks: number[]; player: 1 | 2}[]
}

export type TorusView = {
  update(state: BoardState): void
  /** Animate (and listen for drags) only while true. */
  setActive(active: boolean): void
}

const cssColor = (name: string): THREE.Color =>
  new THREE.Color(
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
      '#888',
  )

export function mountTorus(host: HTMLElement): TorusView {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true})
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
  const canvas = renderer.domElement
  canvas.className = 'torus-canvas'
  canvas.setAttribute('aria-label', 'The board on a torus')
  canvas.setAttribute('role', 'img')
  host.replaceChildren(canvas)

  const scene = new THREE.Scene()
  // Far enough back that the whole donut (radius 2.23) fits in the square frame.
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50)
  camera.position.set(0, 3.2, 7.2)
  camera.lookAt(0, 0, 0)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.3))
  const sun = new THREE.DirectionalLight(0xffffff, 1.6)
  sun.position.set(3, 5, 4)
  scene.add(sun)

  const world = new THREE.Group() // everything spins together
  scene.add(world)
  const bedMat = new THREE.MeshStandardMaterial({roughness: 0.95, metalness: 0})
  const bed = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.68, 48, 120),
    bedMat,
  )
  bed.rotation.x = Math.PI / 2 // TorusGeometry lies in the XY plane; lay it flat
  world.add(bed)
  const seams = new THREE.Group() // the two seams, drawn like the arrows on the frame
  world.add(seams)
  const marks = new THREE.Group() // seeds and vines, rebuilt on every update
  world.add(marks)

  const seedMat = new THREE.MeshStandardMaterial({roughness: 0.7})
  const vineMat: Record<1 | 2, THREE.MeshStandardMaterial> = {
    1: new THREE.MeshStandardMaterial({roughness: 0.6}),
    2: new THREE.MeshStandardMaterial({roughness: 0.6}),
  }
  const seamMat = new THREE.MeshStandardMaterial({
    roughness: 0.9,
    transparent: true,
    opacity: 0.55,
  })
  const seedGeo = new THREE.SphereGeometry(0.06, 16, 12)
  const v3 = (p: Pt, lift: number): THREE.Vector3 => {
    const q = torusPoint(p.x, p.y, lift)
    return new THREE.Vector3(q.x, q.y, q.z)
  }

  const recolor = (): void => {
    bedMat.color = cssColor('--bed')
    seedMat.color = cssColor('--seed')
    vineMat[1].color = cssColor('--p1')
    vineMat[2].color = cssColor('--p2')
    seamMat.color = cssColor('--frame')
  }
  recolor()

  // The seams: the board's left/right edge is one ring around the tube; the top/bottom
  // edge is one ring around the donut. Thin, half transparent, so they read as the frame.
  const seamTube = (pts: Pt[]): THREE.Mesh => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(p => v3(p, 0.004)),
      true,
    )
    return new THREE.Mesh(
      new THREE.TubeGeometry(curve, pts.length, 0.012, 6, true),
      seamMat,
    )
  }
  const ring: Pt[] = []
  const tube: Pt[] = []
  for (let k = 0; k < 96; k++) {
    ring.push({x: (500 * k) / 96, y: 0})
    tube.push({x: 0, y: (500 * k) / 96})
  }
  seams.add(seamTube(ring), seamTube(tube))

  let size = 0
  const fit = (): void => {
    const w = Math.max(120, Math.min(host.clientWidth || 300, 420))
    if (w === size) return
    size = w
    renderer.setSize(w, w, false)
    canvas.style.width = `${w}px`
    canvas.style.height = `${w}px`
  }

  let active = false
  let frame = 0
  let spin = 0 // the current turn about the vertical axis, radians
  let tilt = 0 // and about the horizontal axis
  let spinTo = 0 // where the turn is heading after a move
  let tiltTo = 0
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const draw = (): void => {
    world.rotation.y = spin
    world.rotation.x = tilt
    renderer.render(scene, camera)
  }
  // Each frame eases the donut toward its target, then stops. Nothing runs while it rests.
  const loop = (): void => {
    frame = 0
    if (!active) return
    fit()
    if (!dragging) {
      const ds = spinTo - spin
      const dt = tiltTo - tilt
      if (Math.abs(ds) + Math.abs(dt) < 0.002) {
        spin = spinTo
        tilt = tiltTo
        draw()
        return
      }
      spin += ds * 0.12
      tilt += dt * 0.12
    }
    draw()
    frame = requestAnimationFrame(loop)
  }
  const wake = (): void => {
    if (active && !frame && !document.hidden)
      frame = requestAnimationFrame(loop)
  }
  // Turn so that board column x faces the camera. Only the turn around the ring follows
  // the board; the tilt goes back to level, since the inside of the ring can never face the
  // camera anyway and an edge-on donut hides everything.
  const face = (x: number): void => {
    const u = (x / B) * 2 * Math.PI
    let target = -Math.PI / 2 - u
    target += Math.round((spin - target) / (2 * Math.PI)) * 2 * Math.PI // the short way round
    spinTo = target
    tiltTo = 0
    if (still) {
      spin = spinTo
      tilt = tiltTo
    }
    wake()
  }

  // Sideways drag spins the donut; up and down tilts it a little. The canvas keeps
  // vertical scrolling for the page (touch-action: pan-y in the CSS).
  let dragging = false
  let lastX = 0
  let lastY = 0
  canvas.addEventListener('pointerdown', e => {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return
    spin += (e.clientX - lastX) * 0.012
    tilt = Math.max(-0.6, Math.min(0.6, tilt + (e.clientY - lastY) * 0.006))
    lastX = e.clientX
    lastY = e.clientY
    if (!frame) draw()
  })
  const stop = (): void => {
    dragging = false
    spinTo = spin // stay where the hand left it until the next move
    tiltTo = tilt
  }
  canvas.addEventListener('pointerup', stop)
  canvas.addEventListener('pointercancel', stop)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
    } else wake()
  })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    recolor()
    if (!frame) draw()
  })

  const update = (state: BoardState): void => {
    for (const m of marks.children) {
      const mesh = m as THREE.Mesh
      mesh.geometry.dispose()
    }
    marks.clear()
    const last = state.edges.length - 2 // the two halves of the newest vine
    state.edges.forEach((e, i) => {
      for (const piece of pieces(e.pts, e.breaks)) {
        if (piece.length < 2) continue
        const curve = new THREE.CatmullRomCurve3(piece.map(p => v3(p, 0.016)))
        const r = i >= last ? 0.03 : 0.024
        marks.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(
              curve,
              Math.max(8, piece.length),
              r,
              6,
              false,
            ),
            vineMat[e.player],
          ),
        )
      }
    })
    for (const s of state.spots) {
      const m = new THREE.Mesh(seedGeo, seedMat)
      m.position.copy(v3(s, 0.02))
      marks.add(m)
    }
    // Keep the seeds in front: face the middle of them (a circular mean, since x wraps).
    if (state.spots.length) {
      let cx = 0
      let sx = 0
      for (const p of state.spots) {
        const u = (p.x / B) * 2 * Math.PI
        cx += Math.cos(u)
        sx += Math.sin(u)
      }
      face(((Math.atan2(sx, cx) / (2 * Math.PI)) * B + B) % B)
    }
    fit()
    draw()
  }

  const setActive = (on: boolean): void => {
    active = on
    if (on) wake()
    if (!on && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  return {update, setActive}
}
