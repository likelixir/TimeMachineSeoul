export type Quality = 'low' | 'balanced' | 'high'
export type Mode = 'walk' | 'aerial'
export type Evidence = 'verified' | 'inferred' | 'illustrative' | 'unknown'
export interface RecordMeta {
  id: string
  era: number | string
  source_ids: string[]
  evidence_status: Evidence
  confidence: number
  notes: string
}
export type XY = [number, number]
/** Survey-local metres. x increases to the right, z down the sheet. Rotation is clockwise in degrees. */
export interface Footprint { x: number; z: number; angle: number; width: number; depth: number }
export interface Building extends RecordMeta {
  kind: 'residential' | 'mall' | 'rice' | 'coal' | 'shop' | 'school' | 'park'
  type: 15 | 17 | null
  number: number | null
  group?: string
  candidateNumber?: number
  numberStatus?: Evidence
  numberSourceIds?: string[]
  typeStatus?: Evidence
  geometry: Footprint
  pixels?: { u: number; v: number; angle: number; width: number; depth: number }
}
export interface Road extends RecordMeta {
  kind: 'road'
  role?: 'arterial' | 'street' | 'footway'
  name?: string
  geometry: {points: XY[]; width: number}
}
export interface Plan {
  transform: {origin: XY; metersPerPixel: number; imageSize: XY; anchors: {name:string; uv:XY; world:XY}[]}
  boundary: XY[]
  buildings: Building[]
  facilities: Building[]
  roads: Road[]
}
export interface WalkPose { x: number; z: number; yaw: number; pitch: number }
export interface Source {
  id: string; title: string; year: string; publisher: string; url: string
  access: string; rights: string; summary: string; group: string
}
export interface Plant {
  x: number; z: number; kind:'tree'|'shrub'|'grass'; height:number; seed:number
}
