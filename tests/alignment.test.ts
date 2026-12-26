import {it,expect,describe} from 'vitest'
import {fitAlignment,applyAlignment} from '../src/alignment'
import type {XY} from '../src/types'
import {plan} from '../src/records'
const controls=plan.transform.anchors.map(a=>a.world)
describe('개인 도판 맞춤',()=>{
  it('같은 격자에서는 항등변환이다',()=>{
    const result=fitAlignment(controls,controls)
    expect(result.rms).toBeCloseTo(0)
    expect(result.angle).toBeCloseTo(0)
    expect(result.check).toBeCloseTo(0)
  })
  it('다른 여백·회전·균등 확대를 되돌리고 네 번째 점을 따로 검사한다',()=>{
    const points=controls.map(p=>applyAlignment({a:1.2,b:.74,tx:13,ty:-91},p))
    const fixed=fitAlignment(points,controls)
    expect(fixed.scale).toBeCloseTo(1/Math.hypot(1.2,.74))
    expect(fixed.angle).toBeCloseTo(-Math.atan2(.74,1.2)*180/Math.PI)
    expect(fixed.rms).toBeCloseTo(0)
    expect(fixed.check).toBeCloseTo(0)
    points[3][0]+=3;points[3][1]+=4
    const shifted=fitAlignment(points,controls)
    expect(shifted.check).toBeCloseTo(5*fixed.scale)
    expect(shifted.transform).toEqual(fixed.transform)
  })
  it('고르지 않은 인쇄의 잔차를 숨기지 않는다',()=>{
    const points:XY[]=controls.map(([x,y])=>[x*1.12,y])
    expect(fitAlignment(points,controls).rms).toBeGreaterThan(1)
  })
  it('같은 점을 반복하거나 순서가 뒤집히면 변환하지 않는다',()=>{
    expect(()=>fitAlignment(controls.slice(1),controls)).toThrow()
    const [a,b,c,d]=controls
    for(const pts of [[a,a,c,d],[a,c,b,d],[[NaN,0] as XY,b,c,d]])
      expect(()=>fitAlignment(pts,controls)).toThrow()
  })
})
