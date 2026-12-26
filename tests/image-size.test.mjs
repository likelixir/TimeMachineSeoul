import {describe,expect,it} from 'vitest'
import {readSize,validSize} from '../src/ui/image-size'
import {readFileSync} from 'node:fs'
import photos from '../data/photos.json'
describe('도판의 디코딩 전 크기 검사',()=>{
  it('수록된 JPEG 다섯 장의 실제 헤더를 판독한다',()=>{
    for(const [i,p] of photos.entries()){
      expect(readSize(readFileSync('public/records/'+p.file),'image/jpeg')).toEqual([900,i===1?606:602])
    }
  })
  it('마커 패딩과 메타데이터 다음의 점진 JPEG 프레임을 찾는다',()=>{
    const file=Uint8Array.of(255,216,255,255,225,0,5,2,22,3,255,194,0,8,8,2,0,4,0,3)
    expect(readSize(file,'image/jpeg')).toEqual([1024,512])
    expect(readSize(file.subarray(0,16),'image/jpeg')).toBeUndefined()
  })
  it('PNG의 가로 세로를 확인해 큰 픽셀 수와 변 길이를 제한한다',()=>{
    const file=Uint8Array.of(137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,46,224,0,0,46,224)
    expect(readSize(file,'image/png')).toEqual([12000,12000])
    expect(validSize(...readSize(file,'image/png'))).toBe(false)
    expect(validSize(0,4096)).toBe(false)
    expect(validSize(13000,10)).toBe(false)
    expect(validSize(6000,4000)).toBe(true)
  })
  it('WebP의 세 가지 헤더와 잘못된 입력을 구분한다',()=>{
    const file=Uint8Array.of(82,73,70,70,30,0,0,0,87,69,66,80,86,80,56,88,10,0,0,0,0,0,0,0,255,3,0,255,1,0)
    expect(readSize(file,'image/webp')).toEqual([1024,512])
    file[20]=2
    expect(readSize(file,'image/webp')).toBeUndefined()
    file[15]=76;file[20]=47
    new DataView(file.buffer).setUint32(21,(511<<14)|1023,true)
    expect(readSize(file,'image/webp')).toEqual([1024,512])
    file[15]=32;file.set([157,1,42,0,4,0,2],23)
    expect(readSize(file,'image/webp')).toEqual([1024,512])
    expect(readSize(file,'image/jpeg')).toBeUndefined()
    expect(readSize(file.slice(0,15),'image/webp')).toBeUndefined()
  })
})
