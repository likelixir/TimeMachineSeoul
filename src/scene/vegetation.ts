import * as THREE from 'three'
import templates from '../../scripts/vegetation-templates.json'
import type { Plant as GroundPlant, Quality } from '../types'

export type Plant = GroundPlant & { y?: number }
const Y = new THREE.Vector3(0, 1, 0)
const Z = new THREE.Vector3(0, 0, 1)
const TAU = Math.PI * 2

/** A small shared, indexed mesh for one plant species, reused by every instance. */
class BotanicalMesh {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private texcoords: number[] = []
  private indices: number[] = []

  private vertex(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: number) {
    this.positions.push(p.x, p.y, p.z)
    this.normals.push(n.x, n.y, n.z)
    this.texcoords.push(u, v)
    this.colors.push(c, c, c)
  }

  private quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, c, d, a)
  }

  branch(row: number[]) {
    const start = new THREE.Vector3().fromArray(row)
    const end = new THREE.Vector3().fromArray(row, 3)
    const axis = end.clone().sub(start).normalize()
    const side = new THREE.Vector3().crossVectors(axis, Math.abs(axis.z) < 0.95 ? Z : Y).normalize()
    const front = new THREE.Vector3().crossVectors(axis, side)
    const segments = row[6] > .005 ? 8 : 4
    const first = this.positions.length / 3
    for (let i = 0; i <= segments; i++) {
      const a = TAU * i / segments
      const normal = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a))
      for (let j = 0; j < 2; j++) {
        const p = (j ? end : start).clone().addScaledVector(normal, row[6 + j])
        this.vertex(p, normal, i / segments, p.y * 8, .82 + .16 * Math.cos(a))
      }
      const k = first + 2 * i
      if (i) this.quad(k - 2, k, k + 1, k - 1)
    }
  }

  /** Leaf clusters use a curved surface and radiating normals instead of a planar normal. */
  spray(root: THREE.Vector3, up: THREE.Vector3, right: THREE.Vector3, value: number, tile: number) {
    const first = this.positions.length / 3
    const outward = root.clone().addScaledVector(up, .5)
    outward.y = 0
    outward.normalize()
    const grass = tile === 3
    const along = grass ? 1 : 2
    const across = grass ? 1 : 2
    for (let j = 0; j <= along; j++) {
      for (let i = 0; i <= across; i++) {
        const u = i / across, v = j / along
        const pos = root.clone().addScaledVector(right, u - .5).addScaledVector(up, v)
        pos.y += (.09 * Math.sin(Math.PI * v) - .08 * Math.abs(u - .5) * v) * up.length()
        const normal = outward.clone().multiplyScalar(.38).addScaledVector(Y, .68 + v * .4)
          .addScaledVector(right, (u - .5) * .95 / right.length()).normalize()
        const color = value * (grass ? .72 + v * .42 : .6 + v * .5)
        this.vertex(pos, normal, (tile + .004 + u * .992) / 4, (.004 + v * .992) / 4, color)
        const k = first + j * (across + 1) + i
        if (i && j) this.quad(k - across - 2, k - 1 - across, k, k - 1)
      }
    }
  }

  finish() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.texcoords, 2))
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    return g
  }
}

function trees(template: typeof templates[number]) {
  const wood = new BotanicalMesh(), foliage = new BotanicalMesh()
  for (const row of template.branches) wood.branch(row)
  for (const row of template.sprays) {
    const root = new THREE.Vector3().fromArray(row)
    const up = new THREE.Vector3().fromArray(row, 3)
    const right = new THREE.Vector3().fromArray(row, 6)
    foliage.spray(root, up, right, row[9], row[10])
    // A crossing spray keeps the underside full at eye level.
    const cross = new THREE.Vector3().crossVectors(up, right).normalize().multiplyScalar(right.length() * .77)
    foliage.spray(root, up.clone().multiplyScalar(.94), cross, row[9] * .86, 1 - row[10])
  }
  return [wood.finish(), foliage.finish()]
}

function groundCover(grass: boolean, simple = false) {
  const g = new BotanicalMesh()
  const count = simple ? 3 : grass ? 4 : 10
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996
    const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
    const out = new THREE.Vector3(-side.z, 0, side.x)
    const width = grass ? 1.58 : simple ? 1.42 : 1.12
    const height = grass ? 1.36 : 1.08
    const root = out.clone().multiplyScalar(simple ? .01 : .12)
    const up = Y.clone().multiplyScalar(height * (.9 + .11 * Math.cos(17 * a)))
    up.addScaledVector(out, grass ? .085 : .36 * Math.sin(a) + .23)
    g.spray(root, up, side.multiplyScalar(width), .98 + .12 * Math.sin(a * 5), grass ? 3 : 2)
  }
  return g.finish()
}

function distantCrown(species: number, elevation: number) {
  const g = new THREE.PlaneGeometry(1.1, 1.1)
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (species + .01 + uv.getX(i) * .98) / 4, (3 - elevation + .01 + uv.getY(i) * .98) / 4)
  }
  // Convert the world-up normal to this impostor's local frame, independently
  // of the viewing azimuth, so that sun and dusk lighting remain consistent.
  const normal = g.getAttribute('normal')
  const pitch = [0, 37, 74][elevation] * Math.PI / 180
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, Math.cos(pitch), Math.sin(pitch))
  return g
}

function contactTexture() {
  const size = 64, data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const r = Math.hypot((i % size + .5) / size - .5, (Math.floor(i / size) + .5) / size - .5) * 2
    data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 2)], 4 * i)
  }
  const map = new THREE.DataTexture(data, size, size)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

function random(seed: number) {
  // Mix before the first draw. Consecutive object IDs otherwise select the
  // same species throughout an entire street with raw xorshift32.
  let v = Math.imul((seed | 0) ^ 0x5742bb1d, 0x21f0aaad)
  v = Math.imul(v ^ (v >>> 16), 0x735a2d97)
  v ^= v >>> 15
  return () => {
    v ^= v << 13
    v ^= v >>> 17
    v ^= v << 5
    return (v >>> 0) / 4294967296
  }
}

/**
 * Illustrative planting, no historical species or planting locations inferred.
 * The world generator supplies coordinates and one stable seed per plant.
 * All camera-dependent work is confined to update(), with no animation loop.
 */
export function createVegetation(items: Plant[], quality: Quality) {
  const group = new THREE.Group()
  group.name = '식재 · 체험용 연출'
  group.userData = {
    id: 'planting', era: 1975, geometry: 'instances', evidence_status: 'illustrative',
    source_ids: [], confidence: 0, notes: '가로수와 관목, 풀의 수종·위치·생육 상태는 체험을 위한 연출입니다.',
  }
  const loader = new THREE.TextureLoader()
  group.visible = false
  let canopyAvailable = true
  const loaded: Promise<void>[] = []
  function asset(name: string) {
    let done!: () => void
    loaded.push(new Promise<void>(resolve => { done = resolve }))
    const map = loader.load(`${import.meta.env.BASE_URL}assets/vegetation-${name}.webp`, done, undefined, () => {
      if (name === 'canopy') canopyAvailable = false
      console.warn(`식재 텍스처 로드 실패 · ${name}`)
      done()
    })
    map.colorSpace = THREE.SRGBColorSpace
    return map
  }
  const canopy = asset('canopy')
  const bark = asset('bark')
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping
  const shade = contactTexture()
  const wood = new THREE.MeshLambertMaterial({ map: bark, vertexColors: true })
  const leaves = new THREE.MeshLambertMaterial({
    map: canopy, vertexColors: true, side: THREE.DoubleSide, alphaTest: .36,
  })
  // A leaf spray is translucent in nature. Give both rendered sides the same
  // crown normal rather than turning the underside of every cutout black.
  leaves.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
  }
  const distant = new THREE.MeshLambertMaterial({
    map: canopy, side: THREE.FrontSide, alphaTest: .28,
  })
  const ao = new THREE.MeshBasicMaterial({
    color: 0x241e12, map: shade, transparent: true, opacity: .54, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  })
  const batches: THREE.InstancedMesh[] = []
  function batch(g: THREE.BufferGeometry, m: THREE.Material, capacity: number, label: string, cast: boolean) {
    const mesh = new THREE.InstancedMesh(g, m, Math.max(1, capacity))
    mesh.name = label
    mesh.castShadow = cast
    mesh.receiveShadow = m !== ao
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.count = 0
    // update() culls by an individual plant's bounding sphere. A single global
    // bounding sphere for this instancing batch would miss most culling work.
    mesh.frustumCulled = false
    group.add(mesh)
    batches.push(mesh)
    return mesh
  }

  const counts = templates.map(() => 0)
  let shrubs = 0, grasses = 0
  const plants = items.map(item => {
    const { x, y = 0, z, height: h, kind } = item
    const rand = random(item.seed)
    const species = Math.floor(rand() * templates.length)
    if (kind === 'tree') counts[species]++
    else if (kind === 'shrub') shrubs++
    else grasses++
    const width = h * (.81 + .38 * rand())
    const matrix = new THREE.Matrix4().makeRotationY(TAU * rand())
      .scale(new THREE.Vector3(width, h, width)).setPosition(x, y, z)
    const color = new THREE.Color().setRGB(.78 + rand() * .37, .82 + rand() * .24, .8 + rand() * .24)
      .multiplyScalar(.78 + rand() * .38)
    const size = kind === 'tree' ? .48 * width : 1.92 * width
    const contact = new THREE.Matrix4().makeScale(size, 1, size).setPosition(x, y + .015, z)
    const sphere = new THREE.Sphere(new THREE.Vector3(x, y + h * .5, z), h * .98)
    return { kind, species, color, matrix, contact, sphere, h, width, close: false }
  })
  const speciesBatches = templates.map((template, i) => {
    const [trunk, crown] = trees(template)
    return {
      wood: batch(trunk, wood, counts[i], '나무 줄기', true),
      canopy: batch(crown, leaves, counts[i], '수관', true),
      far: [0, 1, 2].map(pitch =>
        batch(distantCrown(i, pitch), distant, counts[i], '원경 가로수', false)),
    }
  })
  const hedge = batch(groundCover(false), leaves, shrubs, '관목', quality !== 'low')
  const smallHedge = batch(groundCover(false, true), leaves, shrubs, '원경 관목', false)
  const grass = batch(groundCover(true), leaves, grasses, '풀', false)
  const contact = batch(new THREE.PlaneGeometry().rotateX(-Math.PI / 2), ao, plants.length, '식재 접지 그림자', false)

  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4()
  const right = new THREE.Vector3(), up = new THREE.Vector3(), face = new THREE.Vector3()
  const scale = new THREE.Vector3(), viewer = new THREE.Vector3(), anchored = new THREE.Vector3()
  const viewCos = [1, Math.cos(37 * Math.PI / 180), Math.cos(74 * Math.PI / 180)]
  const qualityScale = quality === 'high' ? 1.35 : quality === 'balanced' ? 1 : .62
  const push = (mesh: THREE.InstancedMesh, pose: THREE.Matrix4, c?: THREE.Color) => {
    const index = mesh.count++
    mesh.setMatrixAt(index, pose)
    if (c) mesh.setColorAt(index, c)
  }

  function update(camera: THREE.Camera) {
    camera.updateWorldMatrix(true, false)
    viewer.setFromMatrixPosition(camera.matrixWorld)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const mesh of batches) mesh.count = 0
    for (const p of plants) {
      const center = p.sphere.center
      const distance2 = viewer.distanceToSquared(center)
      // Keep close, off-screen casters around the visitor.
      if (distance2 > 18 * 18 && !frustum.intersectsSphere(p.sphere)) continue
      const distance = Math.sqrt(distance2)
      const d = distance / qualityScale
      if (p.kind === 'grass') {
        if (d > 30) continue
        push(grass, p.matrix, p.color)
      } else if (p.kind === 'shrub') {
        if (d > 210) continue
        push(d < 23 ? hedge : smallHedge, p.matrix, p.color)
      } else {
        const species = speciesBatches[p.species]
        const lod = THREE.MathUtils.clamp(p.h * 6.2, 20, 45)
        p.close = d < lod * (p.close ? 1.12 : 1)
        if (p.close) {
          push(species.wood, p.matrix)
          push(species.canopy, p.matrix, p.color)
        } else {
          face.subVectors(viewer, center).normalize()
          const pitch = face.y < .317 ? 0 : face.y < .824 ? 1 : 2
          right.set(face.z, 0, -face.x)
          if (right.lengthSq() < .00001) right.set(1, 0, 0)
          right.normalize()
          up.crossVectors(face, right)
          // Reproject the trunk to the same point on the ground as the 3D
          // model. Keep the crown round when seen nearly from above.
          const stretch = pitch === 2 ? 1 : .5 + .5 * up.y / viewCos[pitch]
          const height = p.h * stretch
          anchored.copy(center)
          if (pitch < 2) anchored.addScaledVector(up, (height * viewCos[pitch] - p.h * up.y) * .5)
          scale.set(p.width, height, height)
          matrix.makeBasis(right, up, face).scale(scale).setPosition(anchored)
          push(species.far[pitch], matrix, p.color)
        }
      }
      if (d < 85 || (p.kind === 'tree' && d < 280)) push(contact, p.contact)
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count !== 0
      if (!mesh.visible) continue
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        if (!attr) continue
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, mesh.count * attr.itemSize)
        attr.needsUpdate = true
      }
    }
  }

  function dispose() {
    group.removeFromParent()
    for (const mesh of batches) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
    for (const resource of [wood, leaves, distant, ao, canopy, bark, shade]) resource.dispose()
    group.clear()
  }

  const ready = Promise.all(loaded).then(() => { group.visible = canopyAvailable })
  return { group, update, dispose, ready }
}
