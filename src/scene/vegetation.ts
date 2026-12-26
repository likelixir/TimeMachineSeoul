import * as THREE from 'three'
import type {StreetVisibility} from './visibility'
import templates from '../../scripts/vegetation-templates.json'
import { design, roofY } from './housing'
import type { Building, Plant as GroundPlant, Quality } from '../types'

export type Plant = GroundPlant & { y?: number }
const Y = new THREE.Vector3(0, 1, 0)
const Z = new THREE.Vector3(0, 0, 1)
const TAU = Math.PI * 2
const DAY = new THREE.Vector3(.65, .67, .48).normalize()
const DUSK = new THREE.Vector3(-.82, .31, .50).normalize()

/** Approximate the fraction of a crown below a building's sun silhouette.
 * Both sun directions are sampled only at construction, never during movement.
 * Near specimens with real shadow maps do not apply these values. */
function skyline(blocks: readonly Building[], sun: THREE.Vector3) {
  const bounds = blocks.map(({ geometry: g, kind }) => {
    const yaw = g.angle * Math.PI / 180
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const height = kind === 'residential' ? roofY + design.parapet : kind === 'mall' ? 7.5 : 3.66
    const invX = 1 / ((sun.x * c + sun.z * s) || 1e-7)
    const invZ = 1 / ((sun.z * c - sun.x * s) || 1e-7)
    const radius = (g.width + g.depth) * .5 + height / sun.y
    return { x: g.x, z: g.z, w: g.width / 2, d: g.depth / 2, radius, c, s, height, invX, invZ }
  })
  return (x: number, y: number, z: number, h: number) => {
    let obstruction = 0
    for (const b of bounds) {
      const dx = x - b.x, dz = z - b.z
      if (Math.abs(dx) > b.radius || Math.abs(dz) > b.radius) continue
      const u = dx * b.c + dz * b.s, v = dz * b.c - dx * b.s
      const t1 = (-b.w - u) * b.invX, t2 = (b.w - u) * b.invX
      const t3 = (-b.d - v) * b.invZ, t4 = (b.d - v) * b.invZ
      const start = Math.max(0, Math.min(t1, t2), Math.min(t3, t4))
      if (Math.min(Math.max(t1, t2), Math.max(t3, t4)) <= start) continue
      obstruction = Math.max(obstruction, b.height - y - start * sun.y)
      if (obstruction >= h) return 1
    }
    return THREE.MathUtils.smoothstep(obstruction, h * .33, h)
  }
}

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
    shader.vertexShader = 'attribute vec4 botanicalView;\nvarying vec4 vPlant;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      // Negative tile IDs mirror a stable subset of the trees on both passes.
      float orientation = botanicalView.x < 0.0 ? -1.0 : 1.0;
      vec2 tile = vec2(abs(botanicalView.x) - 1.0, botanicalView.y);
      vec2 localUV = vec2((uv.x - 0.5) * orientation + 0.5, uv.y);
      vMapUv = (tile + localUV * 0.98 + 0.01) * 0.25;
      vPlant = vec4(uv, botanicalView.zw);
    `)
    if (shadow) {
      shader.fragmentShader = 'varying vec4 vPlant;\n' + shader.fragmentShader
      // Narrow shadows project onto a few pixels at oblique angles. Recover
      // silhouette coverage lost to filtering and add a soft contact at the foot.
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        float silhouette = smoothstep(0.025, 0.64, texture2D(map, vMapUv, 0.72).a);
        vec2 foot = (vPlant.xy - vec2(0.5, vPlant.w)) * vec2(5.6, 8.9);
        float contact = max(0.0, 1.0 - dot(foot, foot));
        vec2 crown = (vPlant.xy - vec2(0.5, 0.635)) * vec2(3.25, 3.25);
        float penumbra = max(0.0, 1.0 - dot(crown, crown));
        float castWeight = (0.67 * silhouette + 0.33 * penumbra) * vPlant.z;
        diffuseColor.a *= max(castWeight, contact * contact * 0.81);
      `)
    } else {
      // Counteract the simulated left-side light of the atlas. A directional
      // gradient and instance tint keep pitch changes close to near-tree values.
      shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `
        #include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          float lateral = 0.65 * orientation + 0.93 * botanicalView.z;
          float value = 0.83 + (uv.x - 0.5) * lateral + botanicalView.w * 0.14;
          vColor.rgb *= clamp(value, 0.24, 1.47);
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
export function createVegetation(items: Plant[], quality: Quality, blocks: readonly Building[] = []) {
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

  const dayShade = skyline(blocks, DAY), duskShade = skyline(blocks, DUSK)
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
    const coverDay = kind === 'grass' ? 0 : dayShade(x, y, z, h)
    const coverDusk = kind === 'grass' ? 0 : duskShade(x, y, z, h)
    const tile = (species + 1) * (rand() < .5 ? -1 : 1)
    const roll = rand() * TAU, axisX = Math.cos(roll), axisZ = Math.sin(roll)
    const tone = rand(), lightness = .78 + .35 * rand()
    const farColor = kind === 'tree' ? new THREE.Color(
      color.r * (.69 + .41 * tone) * lightness,
      color.g * (.94 + .10 * tone) * lightness,
      color.b * (1.07 - .21 * tone) * lightness,
    ) : color
    return { kind, species, tile, axisX, axisZ, color, farColor, coverDay, coverDusk,
      matrix, contact, sphere, h, width, close: false }
  })
  const treesOnly = plants.filter(p => p.kind === 'tree')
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
  const hedge = batch(groundCover(false), leaves, shrubs, '관목', true)
  const smallHedge = batch(groundCover(false, true), leaves, shrubs, '원경 관목', false)
  const grass = batch(groundCover(true), leaves, grasses, '풀', false)
  const smallGrass = batch(groundCover(true, true), leaves, grasses, '원경 풀', false)
  const contact = batch(new THREE.PlaneGeometry().rotateX(-Math.PI / 2), ao, plants.length, '식재 접지 그림자', false)

  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4()
  const right = new THREE.Vector3(), up = new THREE.Vector3(), face = new THREE.Vector3()
  const scale = new THREE.Vector3(), viewer = new THREE.Vector3(), anchored = new THREE.Vector3()
  const viewCos = [1, Math.cos(37 * Math.PI / 180), Math.cos(74 * Math.PI / 180)]
  const color = new THREE.Color()
  const push = (mesh: THREE.InstancedMesh, pose: THREE.Matrix4, c?: THREE.Color) => {
    const index = mesh.count++
    mesh.setMatrixAt(index, pose)
    if (c) mesh.setColorAt(index, c)
  }

  const shadowRight = new THREE.Vector3(), shadowAxis = new THREE.Vector3()
  let previousQuality = quality
  /** Quality switches change the live cutoffs and material settings only. */
  function update(camera: THREE.Camera, moving = false, dusk = false, currentQuality: Quality = quality, visibility?: StreetVisibility) {
    const high = currentQuality === 'high', low = currentQuality === 'low'
    const qualityScale = high ? 1.35 : low ? .62 : 1
    const qualityChange = previousQuality !== currentQuality
    previousQuality = currentQuality
    if (qualityChange && canopy.anisotropy !== (high ? 4 : 1)) {
      canopy.anisotropy = high ? 4 : 1
      canopy.needsUpdate = true
    }
    const sun = dusk ? DUSK : DAY
    shadowRight.set(sun.z, 0, -sun.x).normalize()
    shadowAxis.set(shadowRight.z, 0, -shadowRight.x)
    camera.updateWorldMatrix(true, false)
    viewer.setFromMatrixPosition(camera.matrixWorld)
    const raised = viewer.y >= 32
    const realShadows = !moving && !low && !raised
    const shrubsEnd = moving ? (low ? 18 : 28) : 174 * qualityScale
    const grassEnd = moving ? (low ? 4 : 8) : 30 * qualityScale
    const radius = raised ? (moving ? 425 : 860) : (moving ? 208 : low ? 355 : 530)
    const farLimit = radius ** 2 + viewer.y ** 2
    const shadeLimit = (moving ? (raised ? 136 : 98) : low ? 285 : high ? 610 : 445) ** 2
    // Exposed leaves already carry sunlit highlights in the generated texture.
    // Cooler mids keep the many tiny crown samples from turning yellow at distance.
    distant.color.setRGB(dusk ? .49 : .51, dusk ? .33 : .62, dusk ? .31 : .90)
    leaves.color.setRGB(.83, .94, 1.12)
    projected.opacity = dusk ? .32 : .44
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const mesh of batches) {
      mesh.count = 0
      mesh.castShadow = realShadows && casters.has(mesh)
      mesh.receiveShadow = realShadows && mesh !== smallHedge && (mesh.material === wood || mesh.material === leaves)
    }
    const candidates = viewer.y > shrubsEnd + 3 ? treesOnly : plants
    const shrubsEnd2 = shrubsEnd ** 2, grassEnd2 = grassEnd ** 2
    for (const p of candidates) {
      const center = p.sphere.center
      const distance2 = viewer.distanceToSquared(center)
      if (distance2 > (p.kind === 'grass' ? grassEnd2 : p.kind === 'shrub' ? shrubsEnd2 : farLimit)) continue
      if ((!realShadows || distance2 > 18 * 18) && !frustum.intersectsSphere(p.sphere)) continue
      if (visibility?.hidden(center.x,center.z,p.sphere.radius)) continue
      const cover = dusk ? p.coverDusk : p.coverDay
      const d2 = distance2 / (qualityScale * qualityScale)
      if (p.kind === 'grass') {
        push(moving || low ? smallGrass : grass, p.matrix, p.color)
      } else if (p.kind === 'shrub') {
        const hedgeMesh = !moving && d2 < 23 ** 2 ? hedge : smallHedge
        const c = hedgeMesh.receiveShadow ? p.color : color.copy(p.color).multiplyScalar(1 - .5 * cover)
        push(hedgeMesh, p.matrix, c)
      } else {
        const species = speciesBatches[p.species]
        const lod = THREE.MathUtils.clamp(p.h * 6.2, 20, 45)
        const close = moving ? distance2 < 1.18 ** 2 : d2 < (lod * (p.close && !qualityChange ? 1.12 : 1)) ** 2
        if (!moving) p.close = close
        if (close) {
          push(species.wood, p.matrix)
          push(species.canopy, p.matrix, realShadows ? p.color : color.copy(p.color).multiplyScalar(1 - .58 * cover))
        } else {
          face.subVectors(viewer, center).normalize()
          const pitch = face.y < .317 ? 0 : face.y < .824 ? 1 : 2
          if (pitch === 2) {
            // Use a stable world-space roll for the top-down template.
            right.set(p.axisX, 0, p.axisZ)
            right.addScaledVector(face, -right.dot(face))
          } else {
            right.set(face.z, 0, -face.x)
          }
          if (right.lengthSq() < .00001) right.set(1, 0, 0)
          right.normalize()
          up.crossVectors(face, right)
          // Reproject the trunk to the same point on the ground as the 3D
          // model. Keep the crown round when seen nearly from above.
          const stretch = pitch === 2 ? 1 : .5 + .5 * up.y / viewCos[pitch]
          const height = p.h * stretch
          anchored.copy(center)
          if (pitch < 2) {
            anchored.y -= .5 * p.h
            anchored.addScaledVector(up, height * viewCos[pitch] * .5)
          }
          scale.set(p.width, height, height)
          matrix.makeBasis(right, up, face).scale(scale).setPosition(anchored)
          far.view.setXYZW(far.mesh.count, p.tile, 3 - pitch, right.dot(sun), face.dot(sun))
          color.copy(p.farColor)
          color.r *= 1 - .50 * cover
          color.g *= 1 - .46 * cover
          color.b *= 1 - .36 * cover
          push(far.mesh, matrix, color)
        }
        if ((!realShadows || !close) && distance2 < shadeLimit) {
          // Project the silhouette in sun space along the light ray down to
          // ground level. Use its own trunk base as the fixed registration point.
          const angle = dusk ? 0 : 1
          const length = p.h / sun.y
          anchored.set(center.x, center.y - p.h * .5 + (raised || moving ? .012 : .142), center.z)
            .addScaledVector(shadowAxis, .5 * length * viewCos[angle])
          scale.set(p.width, length, 1)
          matrix.makeBasis(shadowRight, shadowAxis, Y).scale(scale).setPosition(anchored)
          const strength = (1 - cover * .8) * Math.min(1, (1 - distance2 / shadeLimit) * 3)
          shadow.view.setXYZW(shadow.mesh.count, p.tile, 3 - angle, strength, .5 - viewCos[angle] / 2.2)
          push(shadow.mesh, matrix)
        }
      }
      // Projected silhouettes already include a contact term at the trunk.
      const separateContact = p.kind !== 'tree' || (p.close && realShadows)
      if (moving ? p.kind === 'shrub' && distance2 < 22 ** 2 : separateContact && d2 < 75 ** 2) {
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
