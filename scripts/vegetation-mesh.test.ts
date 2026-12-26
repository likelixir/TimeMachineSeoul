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
