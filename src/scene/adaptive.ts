import type {Quality} from '../types'

/** Measure the user's continuous input, not asset loading or time spent
 * reading an exhibit. Quantized changes avoid reallocating on every frame. */
export class MotionBudget {
  private previous=0
  private samples:number[]=[]
  factor=1
  reset(){
    this.previous=0
    this.samples.length=0
    this.factor=1
  }
  sample(time:number,active:boolean,software:boolean){
    const gap=time-this.previous
    if(!active||!this.previous||gap>300){
      this.previous=active?time:0
      this.samples.length=0
      return
    }
    this.previous=time
    if(gap<3)return
    this.samples.push(gap)
    if(this.samples.length<10)return
    this.samples.sort((a,b)=>a-b)
    // Discard the single worst scheduling gap and use the 60th percentile.
    const ms=this.samples[5]
    this.samples.length=0
    const target=software?62:34
    if(ms>target*1.05)this.factor=Math.max(software?.75:.56,this.factor-(ms>1.4*target?.17:.1))
    else if(ms<target*.67)this.factor=Math.min(1.08,this.factor+.055)
  }
  pixels(quality:Quality,walking:boolean){
    const budget=quality==='high'?552:quality==='low'?362:walking?400:380
    return Math.round(budget*this.factor/8)*8
  }
}
