// Inspect static raster headers before image.decode(). Limiting the compressed
// file length alone does not bound the memory a large map requires.
export const pixelLimit=24_000_000
export const sideLimit=12_288
export const fileLimit=40*1024*1024
export function readSize(bytes:Uint8Array,mime:string):[number,number]|undefined{
  const at=(i:number,...values:number[])=>values.every((v,n)=>bytes[i+n]===v)
  const get16=(i:number)=>bytes[i]*256+bytes[i+1]
  const le24=(i:number)=>bytes[i]+bytes[i+1]*256+bytes[i+2]*65536
  if(mime==='image/png'&&bytes.length>=24&&at(0,137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82)){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    return [view.getUint32(16),view.getUint32(20)]
  }
  if(mime==='image/jpeg'&&at(0,255,216)){
    let pos=2
    while(pos<bytes.length-3&&bytes[pos]===255){
      while(bytes[pos]===255)pos++
      const mark=bytes[pos++]
      if(mark===0xda||mark===0xd9||!mark)break
      if(mark===1||(mark>=0xd0&&mark<=0xd8))continue
      const length=get16(pos)
      if(length<2||pos+length>bytes.length)break
      if(mark>=0xc0&&mark<=0xcf&&![0xc4,0xc8,0xcc].includes(mark)){
        if(length<8)break
        return [get16(pos+5),get16(pos+3)]
      }
      pos+=length
    }
  }
  if(mime==='image/webp'&&bytes.length>=25&&at(0,82,73,70,70)&&at(8,87,69,66,80,86,80,56)){
    if(bytes[15]===76&&bytes[20]===47){
      const bits=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(21,true)
      return [(bits&16383)+1,((bits>>>14)&16383)+1]
    }
    if(bytes.length<30)return
    if(bytes[15]===88&&!(bytes[20]&2))return [le24(24)+1,le24(27)+1]
    if(bytes[15]===32&&at(23,157,1,42))return [(bytes[26]|bytes[27]<<8)&16383,(bytes[28]|bytes[29]<<8)&16383]
  }
}
export function validSize(width:number,height:number){
  return width>0&&height>0&&width<=sideLimit&&height<=sideLimit&&width*height<=pixelLimit
}
