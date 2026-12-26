// Reuse the same tests against the loopback player extracted from the final ZIP.
// The regular config builds its own Vite preview. This one only reads port 4173.
import original from '../playwright.config.mjs'
import {fileURLToPath} from 'node:url'

export default {
  ...original,
  testDir:fileURLToPath(new URL('../tests/',import.meta.url)),
  outputDir:fileURLToPath(new URL('../test-results/player/',import.meta.url)),
  webServer:undefined
}
