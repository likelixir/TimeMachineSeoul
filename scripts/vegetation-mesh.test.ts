import * as THREE from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createVegetation, type Plant } from '../src/scene/vegetation'

const items: Plant[] = Array.from({ length: 108 }, (_, seed) => ({
  kind: seed < 64 ? 'tree' : seed < 90 ? 'shrub' : 'grass',
  seed,
  height: seed < 64 ? 5 : seed < 90 ? 1.1 : .2,
  x: (seed % 8 - 3.5) * 3,
  z: Math.floor(seed / 8) * -3,
}))

function viewpoint(height: number, z: number) {
  const camera = new THREE.PerspectiveCamera(60, 1.6, .1, 1200)
  camera.position.set(0, height, z)
  camera.lookAt(0, 2, -10)
  return camera
}

// Geometry checks run in Node. The integration suite decodes the actual WebP files.
beforeEach(() => {
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((_, ready) => {
    const map = new THREE.Texture<HTMLImageElement>()
    queueMicrotask(() => ready?.(map))
    return map
  })
})
afterEach(() => { vi.restoreAllMocks() })

it('renders distinct trees for sequential seeds, with finite attributes and safe instance counts', async () => {
  const v = createVegetation(items, 'high')
  await v.ready
  try {
    const meshes = v.group.children as THREE.InstancedMesh[]
    for (const mesh of meshes) {
      for (const attr of Object.values(mesh.geometry.attributes)) {
        expect(attr.array.every(Number.isFinite)).toBe(true)
      }
    }
    v.update(viewpoint(1.6, 6))
    expect(meshes.filter(m => m.name === '수관' && m.visible).length).toBe(4)
    for (const camera of [viewpoint(1.6, 8), viewpoint(45, 55), viewpoint(190, 14)]) {
      v.update(camera)
      for (const m of meshes) {
        expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count)
        expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
      }
    }
    expect(meshes.filter(m => m.name === '원경 가로수').reduce((n, m) => n + m.count, 0)).toBe(64)
  } finally {
    v.dispose()
  }
  expect(v.group.children).toHaveLength(0)
})

it('reduces the visible triangle budget on lower quality and culls distant off-camera plants', () => {
  const triangles = (quality: 'low' | 'balanced' | 'high') => {
    const v = createVegetation(items, quality)
    try {
      const camera = viewpoint(1.6, 14)
      v.update(camera)
      const meshes = v.group.children as THREE.InstancedMesh[]
      const total = meshes.reduce((n, m) => n + m.count * (m.geometry.index?.count ?? 0) / 3, 0)
      camera.position.z = 300
      camera.lookAt(0, 2, 500)
      v.update(camera)
      expect(meshes.every(mesh => mesh.count === 0)).toBe(true)
      return total
    } finally {
      v.dispose()
    }
  }
  const balanced = triangles('balanced')
  expect(balanced).toBeGreaterThan(triangles('low'))
  expect(balanced).toBeLessThan(triangles('high'))
})

it('switches quality and movement budgets without replacing any instance buffers', () => {
  const v = createVegetation(items, 'low')
  const camera = viewpoint(1.6, 14)
  try {
    const meshes = v.group.children as THREE.InstancedMesh[]
    const arrays = meshes.map(mesh => mesh.instanceMatrix.array)
    const triangles = () => meshes.reduce((n, m) => n + m.count * (m.geometry.index?.count ?? 0) / 3, 0)
    v.update(camera, false, false, 'low')
    const low = triangles()
    expect(meshes.every(m => !m.castShadow)).toBe(true)
    v.update(camera, false, false, 'high')
    expect(triangles()).toBeGreaterThan(low)
    expect(meshes.some(m => m.visible && m.castShadow)).toBe(true)
    v.update(camera, true, false, 'high')
    expect(triangles()).toBeLessThan(low)
    expect(meshes.every(m => !m.castShadow)).toBe(true)
    v.update(camera, false, false, 'low')
    expect(triangles()).toBe(low)
    expect(meshes.every((m, i) => m.instanceMatrix.array === arrays[i])).toBe(true)
  } finally {
    v.dispose()
  }
})

it('anchors distant crowns and applies building shade only in the relevant sun direction', () => {
  const tree: Plant = { kind: 'tree', x: 0, z: 0, height: 5, seed: 43 }
  const empty = createVegetation([tree], 'balanced')
  const built = createVegetation([tree], 'balanced', [{
    id: 'test-slab', kind: 'residential', geometry: { x: 5, z: 4, width: 5, depth: 4, angle: 0 },
    type: null, number: null, era: 1975, evidence_status: 'illustrative', source_ids: [], notes: 'Test', confidence: 0,
  }])
  const camera = viewpoint(45, 60)
  const read = (v: typeof empty, dusk: boolean) => {
    v.update(camera, false, dusk)
    const distant = v.group.getObjectByName('원경 가로수') as THREE.InstancedMesh
    const shadow = v.group.getObjectByName('수관 투영 그림자') as THREE.InstancedMesh
    expect(distant.count).toBe(1)
    const tint = new THREE.Color(), pose = new THREE.Matrix4()
    distant.getColorAt(0, tint)
    distant.getMatrixAt(0, pose)
    const foot = new THREE.Vector3(0, -.5 * Math.cos(37 * Math.PI / 180), 0).applyMatrix4(pose)
    expect(foot.length()).toBeLessThan(1e-5)
    shadow.getMatrixAt(0, pose)
    return { g: tint.g, x: pose.elements[12], strength: shadow.geometry.getAttribute('botanicalView').getZ(0) }
  }
  try {
    const day = read(built, false)
    expect(day.g).toBeLessThan(read(empty, false).g)
    expect(day.strength).toBeLessThan(read(empty, false).strength)
    expect(day.x).toBeLessThan(0)
    const dusk = read(built, true)
    expect(dusk.g).toBeCloseTo(read(empty, true).g)
    expect(dusk.x).toBeGreaterThan(0)
  } finally {
    empty.dispose()
    built.dispose()
  }
})
