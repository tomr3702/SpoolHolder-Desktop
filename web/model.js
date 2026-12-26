export const LOW=10
export const finishes={solid:'Solid',silk:'Silk',transparent:'Transparent / translucent',multi:'Multicolour',rainbow:'Rainbow'}
export const tips={unknown:'Unknown',brass:'Brass',steel:'Hardened steel',other:'Other'}
export const life={new:'Unopened',open:'In use',empty:'Archived'}
export const unitOf=loc=>/^ace[12]-[1-4]$/.test(loc) ? Number(loc[3]) : 0
export const parked=(s,loc)=>loc==='external' && s.aces>0
export const inStorage=(s,loc)=>loc==='storage' || parked(s,loc)
export const live=(s,loc)=>loc==='external' ? s.aces===0
  : !!unitOf(loc) && unitOf(loc)<=s.aces
export const displayLocation=loc=>loc==='storage' ? 'Storage' : loc==='external' ? 'External holder'
  : `ACE ${loc[3]} · Slot ${loc[5]}`
export const locations=s=>['storage',...Array.from({length:4*s.aces},(_,i)=>
  `ace${Math.floor(i/4)+1}-${1+i%4}`),'external']
export const at=(s,loc)=>s.reels.find(r=>r.location===loc)
export const byId=(a,id)=>a.find(x=>x.id===id)
export const profile=(s,r)=>byId(s.profiles,r.profile)
export const summary=s=>{
  const stock=s.reels.filter(r=>r.life!=='empty')
  return {total:stock.length,storage:stock.filter(r=>inStorage(s,r.location)).length,
    loaded:stock.filter(r=>!inStorage(s,r.location)).length,active:stock.filter(r=>live(s,r.location)).length,
    low:stock.filter(r=>r.left<=LOW).length,archive:s.reels.length-stock.length,
    profiles:s.profiles.length,nozzles:s.nozzles.filter(n=>n.place!=='archive').length,aces:s.configured?s.aces:0,
    accepted:s.profiles.reduce((a,p)=>a+p.history.filter(x=>x.kind==='accepted').length,0)}
}
export function nextCode(s) {
  const reserved=new Set(s.reels.map(r=>r.code))
  for(let i=0;i<26*99;i++) {
    const code=String.fromCharCode(65+Math.floor(i/99))+String(i%99+1).padStart(2,'0')
    if(!reserved.has(code)) return code
  }
  for(let i=1;i<36**3;i++) {
    const code=i.toString(36).toUpperCase()
    if(!reserved.has(code)) return code
  }
  return ''
}
export const boxAt=(s,id)=>s.nozzles.find(n=>n.place===id)
export const emptyBox=s=>s.box.filter(b=>!boxAt(s,b.id))
export const kit=[0.2,0.4,0.6,0.8]
export const nozzleName=n=>n.name || `${n.diameter} mm`
export const validHex=value=>typeof value==='string' && /^#[0-9A-F]{6}$/.test(value)
export const validCode=code=>typeof code==='string' && /^[A-Z0-9]{1,3}$/.test(code)
