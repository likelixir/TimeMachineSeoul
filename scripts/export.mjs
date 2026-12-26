import {runnerImport} from 'vite'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const {module:{pair,sample,pose}}=await runnerImport('./src/scene/slice.ts')
const {module:{housing}}=await runnerImport('./src/scene/housing.ts')
const parts=housing(pair[0])
const slots=parts.map(p=>p[10]).filter(v=>v!==undefined)
assert.equal(new Set(slots).size,slots.length,'duplicate tile index')
assert.ok(Math.max(...slots)<1120)
mkdirSync('.work',{recursive:true})
writeFileSync('.work/module.json',JSON.stringify(parts))
writeFileSync('.work/slice.json',JSON.stringify({...sample(),pose,eye:1.6,fov:57,sun:[.65,.67,.48]}))
console.log('Canonical blocks:',parts.length,'bake slots:',slots.length,'last:',Math.max(...slots))
