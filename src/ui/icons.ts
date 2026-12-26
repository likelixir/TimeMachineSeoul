const drawings:Record<string,string>={
  explore:'M12 2 22 7.5V17L12 22 2 17V7.5L12 2Zm0 20v-9.4M2 7.5l10 5.1L22 7.5M7 4.7l10 5.4',
  map:'M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21V5.5ZM9 3v15.5M15 5.5V21',
  time:'M3 11a9 9 0 1 1 2.45 7.2M3 5v6h5.8M12 7v5l3.6 2.1',
  archive:'M3.5 8.3h17V21h-17zM2.5 3h19v5.3h-19zM9.5 12.3h5',
  help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9 9.4c.2-3.8 6.1-3.5 6.1 0 0 2.3-3.1 2.3-3.1 4.3M12 17h.01',
  settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm-6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  collapse:'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
  external:'M14 4h6v6m0-6L10 14M9 5H4v15h15v-5',
  walk:'M10.5 4a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0ZM5.5 12l1.1-3L11 7.5l2.4 1.1 2.2 3.4 3 .8M11 8l-1 5.5 4.9 2.8L17 22m-7-8.5L9 17l-4 4',
  layers:'M2 8 12 3 22 8 12 13 2 8Zm0 4.5 10 5 10-5m-20 4.5L12 22l10-5',
  direction:'m19.5 4.5-4 11-11 4 4-11zM9 9l6 6',
  compass:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM16.5 7.5l-2.7 6.3-6.3 2.7 2.7-6.3 6.3-2.7Z',
  route:'M5 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0ZM14 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0ZM14 6H7a3 3 0 0 0 0 6h10a3 3 0 0 1 0 6h-7',
  pin:'M19.1 10c0 5-7.1 11.5-7.1 11.5S4.9 15 4.9 10a7.1 7.1 0 1 1 14.2 0Zm-10 0a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0Z',
  garden:'M12 21v-5M12 21Q6 22 4 17q5-1 8 4ZM12 21q6 1 8-4-5-1-8 4ZM14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM9 5a3 3 0 1 1 6 0 3 3 0 0 1 2 6 3 3 0 0 1-5 3 3 3 0 0 1-5-3 3 3 0 0 1 2-6Z',
  buildings:'M3 21V4h11v17M2 21h20M14 9h7v12M7 8h.4M11 8h.4M7 12h.4M11 12h.4M7 16h.4M11 16h.4M17.5 13h.4M17.5 17h.4',
  store:'M3 10 5 4h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM4.5 12.7V21h15v-8.3M9 21v-5h6v5M9 10l1-6m5 6-1-6',
  gate:'M4 21V6h16v15m-13 0V9h10v12M2 6h20L12 2z',
  basket:'M2.5 9h19M3 9l2.5 10h13L21 9M11 4 6 9m7-5 5 5m-9 3 1 4m5-4-1 4',
  sun:'M17.1 12a5.1 5.1 0 1 1-10.2 0 5.1 5.1 0 1 1 10.2 0ZM12 1.7V4m0 16v2.3M1.7 12H4m16 0h2.3M4.6 4.6l1.7 1.7m11.4 11.4 1.7 1.7M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7',
  dusk:'M2 17h20M4 21h16M6 16a6 6 0 0 1 12 0M12 3v3M3 7l2.4 2.3M21 7l-2.4 2.3M2 12l1.1.5M22 12l-1.1.5',
  up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',back:'m14.5 6-6 6 6 6',right:'m9.5 6 6 6-6 6',
  next:'M4 12h16m-6-6 6 6-6 6',close:'M6 6l12 12M6 18 18 6',
  reset:'M4 9a8.4 8.4 0 1 1 .4 7M3.5 3v6.5H10',
  home:'M3 10 12 3l9 7m-16-1v12h5v-7h4v7h5V9',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',check:'m4 12 5.5 5.5L20 6',
  search:'M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 11v6M12 7.5h.01',
  play:'m7 4 13 8-13 8Z',pause:'M8 5h1v14H8V5zm7 0h1v14h-1V5Z',
  upload:'M4 14v6h16v-6M12 3v12M6.5 8.5 12 3l5.5 5.5',
  locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v5m0 10v5M2 12h5m10 0h5',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0zm7-3v4',
  eye:'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  book:'M3 4c3-1 6-.5 9 1.5 3-2 6-2.5 9-1.5v15c-3-1-6-.5-9 1.5C9 18.5 6 18 3 19V4Zm9 1.5v15',
  hide:'M4 8H2v-6h6m8 0h6v6M2 16v6h6m8 0h6v-6M9 12h6',
  flag:'M5 21V4c6-4 8 4 15 0v10c-7 4-9-4-15 0',
  ruler:'m3 15 12-12 6 6L9 21l-6-6Zm4-4 2 2m1-5 2 2m1-5 2 2',
  folder:'M2 20V5h8l2 3h10v12z',
  adjust:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M9 12h6m-3-3v6'
}
export function icon(name:string,size=20,cls=''){
  return `<svg class="icon ${cls}" aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${drawings[name]||drawings.pin}"/></svg>`
}
export function iconButton(action:string,shape:string,label:string,size=20,cls=''){
  return `<button type="button" class="icon-btn ${cls}" data-action="${action}" aria-label="${label}" title="${label}">${icon(shape,size)}</button>`
}
export function escape(value:string){
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
export function external(url:string,label:string,cls='',size=15) {
  return `<a target="_blank" rel="noreferrer noopener" class="${cls}" href="${escape(url)}">${escape(label)}${icon('external',size)}</a>`
}
export function el<T extends HTMLElement=HTMLElement>(selector:string,root:ParentNode=document):T{
  const item=root.querySelector<T>(selector)
  if(!item)throw new Error('요소를 찾을 수 없습니다. '+selector)
  return item
}
