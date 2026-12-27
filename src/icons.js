const icons={
  follow:'<path d="M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"/>',
  library:'<path d="M3 4v16m4-16v16m5-16v16m3-15 5 14"/>',
  music:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
  book:'<path d="M12 6C9 3.4 5.3 3.5 2 4v15c3.5-.5 7-.45 10 2 3-2.45 6.5-2.5 10-2V4c-3.3-.5-7-.6-10 2Zm0 0v15"/>',
  edit:'<path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7"/><path d="m19 2 3 3-11 11-4 1 1-4Zm-3 3 3 3"/>',
  settings:'<path d="m9.8 2-.6 2.5-2.1 1.2-2.5-.6L2.3 9l1.9 1.8v2.4L2.3 15l2.3 3.9 2.5-.6 2.1 1.2.6 2.5h4.4l.6-2.5 2.1-1.2 2.5.6 2.3-3.9-1.9-1.8v-2.4L21.7 9l-2.3-3.9-2.5.6-2.1-1.2-.6-2.5z"/><circle cx="12" cy="12" r="3.4"/>',
  keyboard:'<rect x="1.5" y="5" width="21" height="14" rx="3"/><path d="M5.5 9h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1M5.5 12h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1M8.6 15.1h6.8"/>',
  shuffle:'<path d="M3 6h3c4 0 8 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-2 4-3.5M21 6h-3c-1.8 0-3.4 1.7-4.4 3M17 2l4 4-4 4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  next:'<path d="m4 7 5 5-5 5m9-10 5 5-5 5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  play:'<path d="M6.5 4.5Q6.5 2.5 8.4 3.5l12.3 7.2q1.93 1.18.08 2.42L8.45 20.56q-1.95 1-1.95-1.02Z" fill="currentColor" stroke="none"/>',
  pause:'<rect x="5" y="4" width="5" height="16" rx="1.3" stroke="none" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.3" stroke="none" fill="currentColor"/>',
  prevCue:'<path d="M5 5v14" stroke-width="2.8"/><path d="M18 5v14L8 12Z" fill="currentColor"/>',
  nextCue:'<path d="M19 5v14" stroke-width="2.8"/><path d="M6 5v14l10-7Z" fill="currentColor"/>',
  back5:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h6"/><path d="M14.7 8.4H10v3.4c5.86-1.77 6.6 6.36-.4 4.22" stroke-width="1.55"/>',
  next5:'<path d="M21 11a9 9 0 1 0-2 7m2-14v7h-6"/><path d="M14.1 8.4H9.6v3.4c5.86-1.77 6.6 6.36-.4 4.22" stroke-width="1.55"/>',
  loop:'<path d="M17 2l4 4-4 4m4-4H7a4 4 0 0 0-4 4v2m4 10-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-2"/>',
  volume:'<path d="M4 9h3l5-4v14l-5-4H4Q3 15 3 14v-4q0-1 1-1Zm12 0a5 5 0 0 1 0 6m2.8-9a9 9 0 0 1 0 12"/>',
  mute:'<path d="M4 9h3l5-4v14l-5-4H4Q3 15 3 14v-4q0-1 1-1Zm12 1 5 5m-5 0 5-5"/>',
  full:'<path d="M3 9V4h6m6 0h6v5M3 15v5h6m6 0h6v-5"/>',
  exitFull:'<path d="M9 4v5H3m18 0h-6V4M3 15h6v5m6 0v-5h6"/>',
  list:'<path d="M8 6h13M8 12h9M8 18h6M3 6h.5M3 12h.5M3 18h.5"/><path d="M18 15v6l4-3z" fill="currentColor"/>',
  beat:'<path d="M3 20 8.5 4h6.1l1.6 4.5M18.6 15l2 5H3m2-5h13.5m-7 1.9 8.9-13.2m-4.6 3.4 3.8 2.5"/>',
  expand:'<circle cx="10.5" cy="10.5" r="6.95"/><path d="m15.5 15.5 5.5 5.5M7.5 10.5h6m-3-3v6"/>',
  shrink:'<circle cx="10.5" cy="10.5" r="6.95"/><path d="m15.5 15.5 5.5 5.5M7.5 10.5h6"/>',
  mirror:'<path d="M12 2v3m0 3v3m0 3v3m0 3v2M8 5 2 18h6Zm8 0 6 13h-6Z"/>',
  reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  delete:'<path d="M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7"/>',
  save:'<path d="M3 4q0-1 1-1h12l5 5v12q0 1-1 1H4q-1 0-1-1Zm5-1v6h8V3M7 21v-7h10v7"/>',
  upload:'<path d="M12 16V3M6.5 8.5 12 3l5.5 5.5M4 14v5a1.6 1.6 0 0 0 1.6 1.6h12.8A1.6 1.6 0 0 0 20 19v-5"/>',
  download:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v3a1.6 1.6 0 0 0 1.6 1.6h12.8A1.6 1.6 0 0 0 20 19v-3"/>',
  speed:'<path d="M3.7 18a9.5 9.5 0 1 1 16.6 0M12 14l5-5"/><circle cx="12" cy="14" r="1.5"/>',
  pin:'<path d="m13.5 3 7.5 7.5-3.5 1-3 3v4L6 10h4l3-3zM4 20l6-6"/>',
  flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  text:'<path d="M3 6V4h18v2M12 4v16m-4 0h8"/>',
  spark:'<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z" fill="currentColor"/>',
  rotate:'<path d="M7.5 7c-3.1.8-5.2 2.7-5.2 5 0 3 4.2 5.4 9.7 5.4 5.4 0 9.7-2.4 9.7-5.4S17.4 6.6 12 6.6m-3 7 3.5 3.8L9 21"/>',
  target:'<path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 2.7 0 1 1 4 2.5q-1 .5-1 2M12 17v.1"/>',
  folder:'<path d="M2 6q0-2 2-2h6l2 2h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM2 10h20"/>',
  undo:'<path d="m9 4-6 6 6 6M3 10h11a6 6 0 0 1 6 6v3"/>',
  external:'<path d="M14 3h7v7M21 3 10 14M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>'
};
export const icon=(name,size=20)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]||''}</svg>`;
export const decorate=(root=document)=>root.querySelectorAll('[data-i]').forEach(e=>{e.innerHTML=icon(e.dataset.i,e.dataset.s||20)});
export function illustration(name){
  const stick=(a,x,y,scale=1)=>`<g transform="translate(${x},${y}) rotate(${a}) scale(${scale})">
    <rect x="-4.3" y="-25" width="8.6" height="35" rx="2.6" fill="currentColor" opacity=".3" stroke="none"/>
    <rect x="-4.3" y="-25" width="8.6" height="35" rx="2.6"/><path d="M-3.5 10v12q3.5 1.8 7 0V10M-3.8 14.8h7.6M-1-19v17" /></g>`;
  const fleck='<path d="m58 13 1.55 4.5L64 19l-4.45 1.55L58 25l-1.55-4.45L52 19l4.45-1.5Z" fill="currentColor" stroke="none"/>';
  const art={
    sticks:stick(-26,28,38)+stick(26,46,38)+'<path d="M37 7v8M26 10l3 7m18-7-3 7"/>',
    clap:'<g transform="rotate(-20 36 37)"><path d="M17 43V31c0-4 5-4 6-1l3 7V16c0-4 6-4 6 0v13-16c0-4 6-4 6 0v17-13c0-4 6-4 6 0v14-8c0-4 6-4 6 0v17q0 18-16 18-13 0-17-15Z" fill="currentColor" fill-opacity=".12"/><path d="M21 26V16q0-5 4-4M53 21q6-1 6 5v13q0 15-12 19M34 3V0m17 11 6-6M11 15 7 9M64 31l5-3"/></g>',
    jump:'<path d="M11 28 22 17l11 11M22 17v23m19-18 11-11 11 11M52 11v23M17 51q18-8 39 0M9 58q26-10 55 0"/>',
    backbeat:stick(27,32,36,.9)+'<path d="M13 33V17m-6 7 6-7 7 7m25 17 8 8 10-17M11 57h48"/>',
    forward:stick(32,40,35)+'<path d="M11 45q-1-24 22-32M21 10l12 3-5 11m19 19q9-2 15-11"/>',
    fast:stick(39,40,39)+'<path d="M13 37 28 18m-8 23 21-29M42 52l17-21"/>',
    lift:stick(-5,24,37,.91)+stick(5,49,37,.91)+'<path d="M29 16l7-8 8 8m-8-8v23"/>',
    spin:stick(90,33,24,.72)+stick(-90,39,42,.72)+'<path d="M11 47Q0 32 12 17m-8 3 8-3 2 8m47-6q12 14 0 29m8-3-8 3-2-8M23 64a13 13 0 0 1 26 0"/>' ,
    sway:stick(-23,22,43,.77)+stick(-23,47,43,.77)+'<path d="M14 12q20-8 45 1m-6-8 6 8-10 4M14 12l6-8m-6 8 10 5"/>',
    rest:stick(50,34,43,.89)+fleck+'<path d="M13 61h48"/>'
  };
  return `<svg viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8" class="illustration" aria-hidden="true">${art[name]||art.sticks}</svg>`;
}
