import {defineConfig} from '@playwright/test'
import {browserPath,softwareArgs} from './scripts/browser.mjs'
export default defineConfig({
  testDir:'tests',testMatch:/\.e2e\.mjs$/,
  fullyParallel:false,workers:1,retries:0,
  timeout:120000,expect:{timeout:16000},reporter:'list',
  use:{
    baseURL:'http://127.0.0.1:4173',locale:'ko-KR',
    viewport:{width:1440,height:900},deviceScaleFactor:1,headless:true,
    launchOptions:{executablePath:browserPath,chromiumSandbox:true,args:softwareArgs},
    serviceWorkers:'block',screenshot:'only-on-failure',
    actionTimeout:18000,navigationTimeout:50000
  },
  webServer:{
    command:'npm run build && node scripts/test-server.mjs',
    url:'http://127.0.0.1:4173',reuseExistingServer:false,gracefulShutdown:{signal:'SIGTERM',timeout:5000},timeout:60000,
  }
})
