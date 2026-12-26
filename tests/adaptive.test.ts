import {describe,expect,it} from 'vitest'
import {MotionBudget} from '../src/scene/adaptive'

describe('연속 입력의 비용에 맞춘 해상도',()=>{
  it('준비 시간과 단발 입력, 한 차례의 지연에는 화질을 유지한다',()=>{
    const m=new MotionBudget()
    m.sample(1450,false,true)
    for(let i=1;i<8;i++)m.sample(1480+120*i,true,true)
    m.sample(5800,true,true)
    for(let i=1;i<=9;i++)m.sample(5800+62*i,true,true)
    m.sample(6600,true,true)
    expect(m.factor).toBe(1)
    m.sample(7100,false,true)
    expect(m.pixels('balanced',true)).toBe(400)
  })
  it('열 번 모인 뒤 단계적으로 낮추고 장비별 하한과 복귀 상한을 지킨다',()=>{
    for(const software of [true,false]){
      const m=new MotionBudget()
      let t=60
      for(let i=0;i<10;i++)m.sample(t+=90,true,software)
      expect(m.factor).toBe(1)
      m.sample(t+=90,true,software)
      expect(m.factor).toBeLessThan(1)
      for(let i=0;i<150;i++)m.sample(t+=96,true,software)
      expect(m.factor).toBe(software?.75:.56)
      expect(m.pixels('low',false)%8).toBe(0)
      expect(m.pixels('high',false)).toBeGreaterThan(m.pixels('balanced',true))
      for(let i=0;i<150;i++)m.sample(t+=14,true,software)
      expect(m.factor).toBe(1.08)
      m.reset()
      expect(m.factor).toBe(1)
    }
  })
})
