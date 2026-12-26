// Small, local workshop illustrations. Every gradient has an instance ID so
// several spools can share a page (including the live preview inside a dialog).
let counter=0
const paths={
  printer:'M4 21h16a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1ZM3 8h18M7 18h10m-7-10v4l2 2 2-2V8M17 5.5h1',
  collection:'M3 5h18v14H3zM3 12h18M9 5v7m6 0v7',
  settings:'M4 7h4m4 0h8M4 17h8m4 0h4M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m4 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18 18 6',back:'m14 6-6 6 6 6',next:'m10 6 6 6-6 6',
  tick:'m4 12 5 5L20 6',check:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-13 0 3 3 5-6',
  down:'m6 9 6 6 6-6',swap:'M3 7h17l-4-4M21 17H4l4 4',
  unload:'M5 18v3h14v-3M12 16V3M6 9l6-6 6 6',
  load:'M5 18v3h14v-3M12 3v13m-6-6 6 6 6-6',
  nozzle:'M8 3h8v6h3v7h-4l-3 5-3-5H5V9h3zM8 6h8M7 9h10m-8 7h6',
  copy:'M8 8h12v13H8zM4 16V3h12',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  filter:'M3 5h18l-7 8v6l-4 2v-8z',list:'M4 5h2m4 0h10M4 12h2m4 0h10M4 19h2m4 0h10',
  grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  edit:'m4 16 12-12 4 4L8 20H4zM13 7l4 4',warn:'M12 3 2 20h20ZM12 9v4m0 3v.5',
  box:'M3 5h18v4H3zM5 9v11h14V9m-9 4h4',external:'M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10Zm0 5h8m-2-7h2v15H4',
  ace:'M2 6h20v12H2ZM7 6v12M12 6v12M17 6v12',
  heat:'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0Zm2-4v7m5-11h2m-2 4h1',
  link:'M13 4h7v7m0-7L10 14m0-9H4v15h15v-6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  reel:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
}
export function icon(key,size=18) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
}
const stops=arr=>arr.map(([at,colour,opacity=1])=>`<stop offset="${at}%" stop-color="${colour}" stop-opacity="${opacity}"/>`).join('')
const vertical=(id,arr)=>`<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${stops(arr)}</linearGradient>`

export function reel(p) {
  const id='r'+(++counter)
  const clear=p.finish==='transparent',silk=p.finish==='silk'
  const bands=[p.hex,...(p.bands || [])]
  const pattern=bands.map((colour,i)=>[i*100/Math.max(bands.length-1,1),colour])
  const face=`url(#${id}rim)`, surface=`url(#${id}body)`
  const coil='M36 17H118C137 17 137 94 118 94H36Z'
  const hole=`<path d="M-9-33Q0-37 9-33L6-20Q0-22-6-20Z" fill="#292b2e" stroke="#17181b" stroke-width="2"/>`
  return `<svg aria-hidden="true" class="reel" viewBox="0 0 156 116">
    <defs>
      <linearGradient id="${id}body" x1="0%" y1="0%" x2="100%" y2="22%">${stops(pattern)}</linearGradient>
      ${vertical(id+'rim',[[0,'#f0f0ed'],[8,'#999c9f'],[26,'#686b71'],[54,'#323539'],[86,'#202225'],[100,'#828589']])}
      ${vertical(id+'side',[[0,'#73777b'],[25,'#505358'],[80,'#27292c'],[100,'#404348']])}
      ${vertical(id+'light',[[0,'#080808',.38],[8,'#fff',.08],[silk?20:26,'#fff',silk?.62:.25],[39,'#fff',.01],[63,'#000',.06],[87,'#000',.4],[99,'#fff',.08]])}
      <pattern id="${id}thread" patternUnits="userSpaceOnUse" width="2.8" height="100" patternTransform="skewX(1)">
        <path d="M0 0V100" stroke="#fff" stroke-width="1" opacity=".27"/>
        <path d="M1.1 0V100" stroke="#000" stroke-width=".6" opacity=".24"/>
      </pattern>
      <radialGradient id="${id}shadow"><stop stop-opacity=".59"/><stop offset="1" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="79" cy="104" rx="74" ry="10" fill="url(#${id}shadow)"/>
    <g transform="rotate(-6 78 58)">
      <ellipse cx="121" cy="56" rx="21" ry="46" fill="${face}" stroke="#1a1a1a"/>
      <ellipse cx="117" cy="56" rx="20" ry="45" fill="url(#${id}side)" stroke="#a9aaab" stroke-width=".7"/>
      ${clear?'<path d="M34 43H117V69H34Z" fill="#999a9b"/>':''}
      <path d="${coil}" opacity="${clear?.48:1}" fill="${surface}"/>
      <path d="${coil}" fill="url(#${id}thread)"/>
      <path d="${coil}" fill="url(#${id}light)"/>
      <ellipse cx="41" cy="56" rx="22" ry="46" fill="${face}" stroke="#191a1b" stroke-width=".85"/>
      <g transform="translate(36 56) scale(.48 1)">
        <circle r="45" stroke="#a6aaad" stroke-width="1.7" fill="url(#${id}side)"/>
        <circle r="39" stroke="#18191a" stroke-width="2.6" fill="none"/>
        ${Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45})">${hole}</g>`).join('')}
        <circle r="16" fill="${face}" stroke="#959698" stroke-width="1.5"/>
        <circle r="12.8" fill="#171819" stroke="#080808" stroke-width="2"/>
        <path d="M-4-11A12 12 0 0 0-4 11" stroke="#606265" stroke-width="3" fill="none"/>
      </g>
    </g>
  </svg>`
}

// A complete hotend assembly, including its leads and plug, like the physical holder.
export function hotend(tip='unknown',empty=false) {
  const id='n'+(++counter)
  const alloy=tip==='brass'?'#e7b957':tip==='steel'?'#8e9398':'#cac2b2'
  if(empty) return `<svg class="hotend" aria-hidden="true" viewBox="0 0 198 62">
    <path d="M10 15h107v-5h60v13h14v10h-14v14h-60v-9H10z" fill="#121212" stroke="#737373" stroke-width="2" stroke-dasharray="5 5" stroke-linejoin="round"/>
    </svg>`
  const metal=`url(#${id}metal)`,copper=`url(#${id}copper)`
  return `<svg aria-hidden="true" class="hotend" viewBox="0 0 198 62">
    <defs>
      ${vertical(id+'copper',[[0,'#6b311a'],[10,'#bc673e'],[24,'#f39a65'],[34,'#ffcca0'],[40,'#ed9662'],[63,'#b84b27'],[82,'#743019'],[99,'#de7a42']])}
      ${vertical(id+'metal',[[0,'#55575a'],[20,'#c6c4bc'],[32,'#fff7f1'],[45,'#aca8a0'],[72,'#454545'],[100,'#989895']])}
      ${vertical(id+'boot',[[0,'#5c5a57'],[12,'#333332'],[45,'#242424'],[89,'#151515'],[100,'#373737']])}
    </defs>
    <path d="M132 42Q94 59 25 50" stroke="#111" stroke-width="9" fill="none"/>
    <path d="M132 42Q94 59 25 50" stroke="#aca191" stroke-width="5" fill="none"/>
    <path d="M132 45Q94 61 25 52" stroke="#688299" stroke-width="2.5" fill="none"/>
    <rect x="5" y="44" width="22" height="13" rx="2" fill="#dad6c9" stroke="#aba69e"/>
    <path d="M5 49H23V56H5Z" fill="#afaa9f"/><path d="M13 47h9v7h-9z" fill="#fcf8df"/>
    <path d="M15 57h11v3H15Z" fill="#afa99b"/>
    <path d="M21 20h124v14H21z" fill="${metal}"/>
    ${[[12,17,21,20],[34,18,12,18],[47,16,45,22],[93,14,8,26]].map(([x,y,w,h])=>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${copper}" stroke="#70371e" stroke-width=".6"/>`).join('')}
    <path d="M103 17h5v20h-5zM110 18h5v18h-5z" fill="${metal}"/>
    <rect x="116" y="7" width="59" height="42" rx="6" fill="url(#${id}boot)" stroke="#0f0f0f" stroke-width="2"/>
    <rect x="119" y="9" width="53" height="35" rx="4" stroke="#4a4a4a" fill="none" stroke-width=".8"/>
    <path d="M175 20h8l9 6v3l-9 6h-8z" fill="${alloy}" stroke="#333" stroke-width="1"/>
    <path d="M176 27h15v2l-9 5h-6z" opacity=".43"/>
    <path d="M179 21v12" stroke="#fff" opacity=".65"/>
  </svg>`
}
