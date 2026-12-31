import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {localOnly} from '../scripts/browser.mjs'

const sources=JSON.parse(readFileSync('data/sources.json','utf8'))
const capture=process.env.RIVER_CAPTURE==='1'
test.describe.configure({timeout:200000})

async function inspect(page,noGL=false){
  const origin=new URL(test.info().project.use.baseURL).origin
  if(noGL)await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      return name==='webgl2'?null:get.call(this,name,...args)
    }
  })
  const errors=await localOnly(page,origin),external=[]
  page.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==origin)external.push(r.url())})
  await page.goto('/?qa')
  if(noGL)await expect(page.locator('#offline')).toBeVisible({timeout:45000})
  else await page.waitForFunction(()=>window.exhibitQA?.snapshot().software===true,null,{timeout:50000})
  const cmd=key=>page.locator(`#river [data-cmd="${key}"]`)
  const stage=id=>page.locator(`#river [data-stage="${id}"]`)
  const map=page.locator('.r-map')
  const ready=async()=>{
    await expect(map).toHaveAttribute('data-ready','true')
    await expect(page.locator('.r-flag')).toBeVisible()
    await expect(page.locator('#river')).toHaveCount(1)
  }
  const pose=()=>map.getAttribute('data-pose')
  const snap=async name=>{
    await ready()
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    const problems=await page.locator('#river').evaluate(root=>{
      const {width,height}=root.getBoundingClientRect()
      const items=[...root.querySelectorAll('button,select,.r-flag,.r-gap,.r-place')].filter(el=>!el.closest('.r-text')&&el.offsetWidth)
      return items.filter(el=>{
        const {x,y,left,top,right,bottom,width:w,height:h}=el.getBoundingClientRect()
        const here=document.elementsFromPoint(x+w/2,y+h/2)[0]
        return left<-.5||right>width+.5||top<-.5||bottom>height+.5||
          (el.tagName==='BUTTON'&&here!==el&&!el.contains(here))
      }).map(el=>el.outerHTML.slice(0,110))
    })
    expect(problems).toEqual([])
    if(!capture)return
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:`docs/river/${name}.jpg`,quality:91,type:'jpeg',animations:'disabled'})
  }
  const enter=async()=>{
    await page.locator('[data-action=river]').click()
    await ready()
    await expect(map).toHaveAttribute('data-mode',noGL?'2D':'3D')
  }
  const links=async()=>{
    const urls=await page.locator('#river a').evaluateAll(list=>list.map(a=>[a.href,a.target,a.rel]))
    expect(urls.length).toBeGreaterThan(0)
    for(const [url,target,rel] of urls){
      expect(sources.some(s=>new URL(s.url).href===url),url).toBe(true)
      expect([target,rel]).toEqual(['_blank','noreferrer noopener'])
    }
  }
  const check=()=>{
    expect(errors.filter(e=>!noGL||!e.includes('Error creating WebGL context'))).toEqual([])
    expect(external).toEqual([])
  }
  await page.locator('nav [data-action=time]').click()
  const t=Date.now()
  await enter()
  if(!noGL){
    const gpu=await map.locator('canvas').evaluate(c=>{
      const g=c.getContext('webgl2')
      return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    })
    console.log('물길 화면 열기부터 첫 그리기 확인까지',Date.now()-t,'ms',gpu)
    expect(gpu).toMatch(/SwiftShader/i)
  }
  return {map,pose,cmd,stage,enter,ready,snap,links,check}
}

test('잠실섬 · 같은 카메라의 6개 시점과 지형별 출처, 독립 계획과 미정합 비교',async({page:p})=>{
  const {map,pose,cmd,stage,ready,snap,links,check}=await inspect(p)
  const initial=await pose()
  await snap('1970')
  await links()
  await p.locator('[data-spot=fork]').click()
  await expect(p.locator('#river-feature')).toHaveValue('fork')
  await expect(p.locator('.r-source')).toContainText('높이 미확인')
  await stage('before').click()
  await snap('1971-before')
  await expect(p.locator('.r-history')).toContainText('1971.4.15')
  await expect(p.locator('.r-history')).toContainText('1971.4.16')
  await expect(p.locator('.r-history')).toContainText('1971.6')
  await p.keyboard.press('ArrowRight')
  await snap('1971-after')
  expect(await pose()).toBe(initial)
  await links()
  await cmd('locate').click()
  await expect.poll(pose).not.toEqual(initial)
  const near=await pose()
  await snap('closure')
  await stage('before').click()
  await snap('opening')
  expect(await pose()).toEqual(near)
  await cmd('reset').click()
  await expect.poll(pose).toEqual(initial)
  await stage('works').click()
  await snap('1972')
  await expect(p.locator('.r-source')).toContainText('잠실대교')
  const canvas=await map.locator('canvas').elementHandle()
  await stage('gap').click()
  await snap('1973')
  await expect(p.locator('.r-gap')).toContainText('1972년 참고도')
  await expect(map).toHaveAttribute('data-shape','works')
  await expect(p.locator('.r-history section')).toHaveCount(5)
  await links()
  await stage('later').click()
  await snap('1974')
  expect(await pose()).toBe(initial)
  await expect(p.locator('.r-streets polyline')).toHaveCount(0)
  await cmd('plan').click()
  await snap('1974-plan')
  await expect(p.locator('.r-streets polyline').first()).toBeVisible()
  await expect(map.locator('canvas')).toBeVisible()
  await cmd('surface').click()
  await ready()
  await expect(map.locator('canvas')).toBeHidden()
  await expect(p.locator('.r-streets polyline').first()).toBeVisible()
  await cmd('surface').click()
  await cmd('compare').click()
  await snap('side')
  await expect(p.locator('.r-comparison')).toHaveAttribute('data-mode','side-by-side')
  await expect(p.locator('.r-comparison .foot')).toHaveCount(80)
  await expect(map.locator('.foot')).toHaveCount(0)
  await expect(p.locator('.r-comparison')).toContainText('경계 중첩')
  await p.locator('#river-hide').check()
  await ready()
  await expect(map.locator('canvas')).toBeHidden()
  await expect(p.locator('.r-pin,.r-streets polyline,.r-comparison .paper')).toHaveCount(0)
  await expect(p.locator('.r-history')).toContainText('건설부공고')
  await p.locator('#river-hide').uncheck()
  await cmd('compare').click()
  await stage('spring').click()
  await ready()
  await expect(p.locator('.r-streets polyline')).toHaveCount(0)
  expect(await canvas.evaluate(c=>c===document.querySelector('.r-map canvas'))).toBe(true)
  await cmd('return').click()
  await expect(p.locator('#river')).toHaveCount(0)
  await expect(p.locator('.intro')).toBeVisible()
  expect(await p.evaluate(()=>window.exhibitQA.snapshot().mode)).toBe('aerial')
  check()
})

test('잠실섬 · WebGL이 없어도 2D 전환, 레이어, 좌표 선택, 반복 진입과 사진 복귀',async({page:p})=>{
  const {map,cmd,stage,pose,snap,enter,ready,check}=await inspect(p,true)
  await expect(cmd('tilt')).toBeHidden()
  await cmd('names').click()
  const b=await map.boundingBox()
  await p.mouse.click(b.x+b.width*.47,b.y+b.height*.355)
  await expect(p.locator('#river-feature')).toHaveValue('fork')
  await stage('later').click()
  await ready()
  await cmd('plan').click()
  await snap('flat')
  for(const key of ['water','sand','crops','banks','site','road']){
    const layer=p.locator(`[data-layer="${key}"]`)
    await layer.click()
    await expect(layer).toHaveAttribute('aria-pressed','false')
  }
  await map.focus()
  await p.keyboard.press('=')
  await expect.poll(pose).toContain('1.32')
  const zoomed=await pose()
  await p.keyboard.press('ArrowRight')
  await expect.poll(pose).not.toEqual(zoomed)
  await p.keyboard.press('Escape')
  await expect(p.locator('#river')).toHaveCount(0)
  await enter()
  await stage('after').click()
  await ready()
  await cmd('close').click()
  await p.locator('[data-era="1"]').click()
  await expect(p.locator('.archive-photo img')).toBeVisible()
  await p.locator('nav [data-action=archive]').click()
  await p.locator('[data-filter="4"]').click()
  await expect(p.locator('.source-row')).toHaveCount(27)
  await p.locator('#query').fill('songpa-air-1972')
  await expect(p.locator('.source-row')).toHaveCount(2)
  await p.locator('#query').fill('air72p22')
  await expect(p.locator('.source-row')).toHaveCount(1)
  await p.locator('.source-row summary').click()
  await expect(p.locator('.source-body')).toContainText('원판과 촬영 범위는 미확인')
  check()
})

test.describe('물길 터치',()=>{
  test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  test('지형 확대, 조감과 사선, 작은 화면의 전후 전환',async({page:p})=>{
    const {cmd,pose,stage,snap,ready,map,check}=await inspect(p)
    await stage('after').tap()
    await snap('mobile')
    await cmd('up').tap()
    await expect(cmd('up')).toHaveAttribute('aria-pressed','true')
    await cmd('tilt').tap()
    await expect(cmd('tilt')).toHaveAttribute('aria-pressed','true')
    await cmd('plus').tap()
    await expect.poll(pose).toContain('1.32')
    const before=await pose()
    const session=await p.context().newCDPSession(p)
    // Start on a real label to catch pins swallowing a pan.
    const b=await p.locator('[data-spot=fork]').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
    for(const [type,dx] of [['touchStart',0],['touchMove',52],['touchEnd',0]]){
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y}]})
    }
    await expect.poll(pose).not.toEqual(before)
    await expect(p.locator('#river-feature')).toHaveValue('bank')
    await cmd('reset').tap()
    await p.locator('[data-spot=fork]').tap()
    await expect(p.locator('#river-feature')).toHaveValue('fork')
    await stage('gap').tap()
    await snap('mobile-1973')
    await stage('later').tap()
    await cmd('plan').tap()
    await snap('mobile-plan')
    await p.setViewportSize({width:360,height:740})
    await ready()
    await snap('narrow')
    await p.setViewportSize({width:844,height:390})
    await snap('landscape')
    await cmd('return').tap()
    await expect(p.locator('#river')).toHaveCount(0)
    check()
  })
})
