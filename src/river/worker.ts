import {terrain} from './terrain'
import type {Shape} from './model'

self.onmessage=({data}:{data:Shape})=>{
  const t=terrain(data)
  self.postMessage({shape:data,terrain:t},{transfer:[t.levels.buffer,t.surface.buffer,t.pixels.buffer]})
}
