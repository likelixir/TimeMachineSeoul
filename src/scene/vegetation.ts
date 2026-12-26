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
        p.addScaledVector(axis, (j ? 1 : -1) * row[6 + j] * .62)
        this.vertex(p, normal, i / segments, p.y * 8, .82 + .16 * Math.cos(a))
      }
      const k = first + 2 * i
      if (i) this.quad(k - 2, k, k + 1, k - 1)
    }
  }

  /** Leaf clusters use a curved surface and radiating normals instead of a planar normal. */
  spray(root: THREE.Vector3, up: THREE.Vector3, right: THREE.Vector3, value: number, tile: number, simple = false) {
    const first = this.positions.length / 3
    const outward = root.clone().addScaledVector(up, .5)
    outward.y = 0
    outward.normalize()
    const grass = tile === 3
    const along = grass || simple ? 1 : 2
    const across = grass || simple ? 1 : 2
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
  const count = simple ? 2 : grass ? 4 : 10
  for (let i = 0; i < count; i++) {
    const a = i * (simple ? Math.PI / 2 : 2.39996)
    const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
    const out = new THREE.Vector3(-side.z, 0, side.x)
    const width = grass ? 2.7 : simple ? 1.42 : 1.26
    const height = grass ? 1.09 : 1.22
    const root = out.clone().multiplyScalar(grass ? .49 : simple ? .01 : .15)
    root.y = grass ? -.08 : -.22
    const up = Y.clone().multiplyScalar(height * (.83 + .22 * Math.cos(17 * a)))
    up.addScaledVector(out, grass ? .12 : .51 * Math.sin(a) + .19)
    g.spray(root, up, side.multiplyScalar(width), .98 + .12 * Math.sin(a * 5), grass ? 3 : 2, simple)
  }
  return g.finish()
}


/** All species and view angles share one draw per pass. The silhouette captured
 * from the direction of the sun can also be projected onto a flat road. */
function impostors(canopy: THREE.Texture, shadow: boolean) {
  const material = new THREE.MeshBasicMaterial({
    map: canopy, alphaTest: shadow ? 0 : .285, color: shadow ? 0x131d24 : 0xffffff,
    transparent: shadow, depthWrite: !shadow, opacity: shadow ? .34 : 1,
    polygonOffset: shadow, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  })
  material.customProgramCacheKey = () => shadow ? 'crown-shadow' : 'crown-far'
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec4 botanicalView;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vMapUv = (botanicalView.xy + uv * 0.98 + 0.01) * 0.25;
    `)
    if (shadow) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        'diffuseColor.a *= texture2D(map, vMapUv, 1.35).a;')
    } else {
      // The source was generated with light on the left. Adjust lateral and
      // back-lighting as the viewpoint changes, without flipping silhouettes.
      shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `
        #include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb *= max(0.47, 0.91 + (uv.x - 0.5) * (0.94 + 1.47 * botanicalView.z) + 0.25 * botanicalView.w);
        #endif
      `)
    }
  }
  return material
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
  canopy.anisotropy = quality === 'high' ? 4 : 1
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
  const distant = impostors(canopy, false)
  const projected = impostors(canopy, true)
  const ao = new THREE.MeshBasicMaterial({
    color: 0x241e12, map: shade, transparent: true, opacity: .42, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  })
  const batches: THREE.InstancedMesh[] = []
  const casters = new Set<THREE.InstancedMesh>()
  function batch(g: THREE.BufferGeometry, m: THREE.Material, capacity: number, label: string, cast: boolean) {
    const mesh = new THREE.InstancedMesh(g, m, Math.max(1, capacity))
    mesh.name = label
    if (cast) casters.add(mesh)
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
    const color = new THREE.Color().setRGB(.84 + rand() * .28, .76 + rand() * .19, .97 + rand() * .26)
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
    }
  })
  const count = Math.max(1, counts.reduce((n, x) => n + x, 0))
  function atlasBatch(material: THREE.Material, name: string) {
    const g = new THREE.PlaneGeometry(1.1, 1.1)
    const view = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4)
    view.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('botanicalView', view)
    return { mesh: batch(g, material, count, name, false), view }
  }
  const far = atlasBatch(distant, '원경 가로수')
  const shadow = atlasBatch(projected, '수관 투영 그림자')
  const hedge = batch(groundCover(false), leaves, shrubs, '관목', quality !== 'low')
  const smallHedge = batch(groundCover(false, true), leaves, shrubs, '원경 관목', false)
  const grass = batch(groundCover(true), leaves, grasses, '풀', false)
  const smallGrass = batch(groundCover(true, true), leaves, grasses, '원경 풀', false)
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

  const sun = new THREE.Vector3(), shadowRight = new THREE.Vector3(), shadowAxis = new THREE.Vector3()
  /** moving trades near detail for simpler direct-lit cards and projected shadows. */
  function update(camera: THREE.Camera, moving = false, dusk = false) {
    if (dusk) sun.set(-.82, .31, .50)
    else sun.set(.65, .67, .48)
    sun.normalize()
    shadowRight.set(sun.z, 0, -sun.x).normalize()
    shadowAxis.set(shadowRight.z, 0, -shadowRight.x)
    distant.color.setRGB(dusk ? .78 : .90, dusk ? .46 : .89, dusk ? .34 : .82)
    projected.opacity = dusk ? .22 : .34
    camera.updateWorldMatrix(true, false)
    viewer.setFromMatrixPosition(camera.matrixWorld)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const mesh of batches) {
      mesh.count = 0
      mesh.castShadow = !moving && casters.has(mesh)
      mesh.receiveShadow = !moving && (mesh.material === wood || mesh.material === leaves)
    }
    for (const p of plants) {
      const center = p.sphere.center
      const distance2 = viewer.distanceToSquared(center)
      // Keep close, off-screen casters around the visitor.
      if ((moving || distance2 > 18 * 18) && !frustum.intersectsSphere(p.sphere)) continue
      const distance = Math.sqrt(distance2)
      const d = distance / qualityScale
      if (p.kind === 'grass') {
        if (moving ? distance > 9 : d > 30) continue
        push(moving ? smallGrass : grass, p.matrix, p.color)
      } else if (p.kind === 'shrub') {
        if (moving ? distance > 53 : d > 210) continue
        push(!moving && d < 23 ? hedge : smallHedge, p.matrix, p.color)
      } else {
        const species = speciesBatches[p.species]
        const lod = THREE.MathUtils.clamp(p.h * 6.2, 20, 45)
        const close = moving ? distance < 3.25 : d < lod * (p.close ? 1.12 : 1)
        if (!moving) p.close = close
        if (close) {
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
          far.view.setXYZW(far.mesh.count, p.species, 3 - pitch, right.dot(sun), face.dot(sun))
          push(far.mesh, matrix, p.color)
        }
        if (moving || !close) {
          // Project the silhouette in sun space along the light ray down to
          // ground level. Use its own trunk base as the fixed registration point.
          const angle = dusk ? 0 : 1
          const length = p.h / sun.y
          anchored.set(center.x, center.y - p.h * .5 + .142, center.z)
            .addScaledVector(shadowAxis, .5 * length * viewCos[angle])
          scale.set(p.width, length, 1)
          matrix.makeBasis(shadowRight, shadowAxis, Y).scale(scale).setPosition(anchored)
          shadow.view.setXYZW(shadow.mesh.count, p.species, 3 - angle, 0, 0)
          push(shadow.mesh, matrix)
        }
      }
      if (moving ? p.kind !== 'grass' && distance < 22 : d < 85 || (p.kind === 'tree' && d < 280)) {
        push(contact, p.contact)
      }
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count !== 0
      if (!mesh.visible) continue
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor, mesh.geometry.getAttribute('botanicalView')]) {
        if (!attr || !('clearUpdateRanges' in attr)) continue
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
    for (const resource of [wood, leaves, distant, projected, ao, canopy, bark, shade]) resource.dispose()
    group.clear()
  }

  const ready = Promise.all(loaded).then(() => { group.visible = canopyAvailable })
  return { group, update, dispose, ready }
}
