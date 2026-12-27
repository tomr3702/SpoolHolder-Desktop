import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dryingPlan} from '../web/guide.js'
import {setup,add,action} from './sample.mjs'

function plan(...items) {
  let state=setup()
  items.forEach(([brand,material,variant=material],i)=>{
    state=action(state,{...add('R'+i,{brand,material,variant}),ack:true,location:'ace1-'+(i+1)})
  })
  return rating=>dryingPlan(state,1,rating)
}
const pla=['JAYO','PLA'],petg=['Generic','PETG'],plus=['eSUN','PLA','PLA+']
test('mixed chamber targets the PLA intersection, not the wet PETG',()=>{
  const p=plan(['eSUN','PETG'],plus,pla,pla)()
  assert.equal(p.target,50)
  assert.equal(p.hours,'8 h')
  assert.deepEqual(p.slots.map(x=>x.status),['separate','within','within','within'])
  assert.deepEqual(p.limits,['R1','R2','R3'])
})
test('common ranges, partial coverage, limiting reel and device',()=>{
  assert.equal(plan(pla,pla)().target,45)
  assert.equal(plan(plus)().hours,'8–12 h')
  assert.equal(plan(petg)().target,55)
  assert.equal(plan(pla,petg)().slots[1].status,'below')
  assert.equal(plan(pla,plus)('45').slots[1].status,'below')
  assert.equal(plan(plus)('45').target,null)
  assert.equal(plan(pla)('unknown').target,null)
  assert.equal(plan(['SUNLU','PLA','Silk PLA+ Tri-Color'])().target,50)
})
test('empty, unsupported, external and high temperature reels',()=>{
  for(const p of [plan(),plan(pla,['X','PC']),plan(['SUNLU','PETG']),plan(['X','ABS']),
    plan(pla,['X','TPU']),plan(['SUNLU','PLA','PLA-CF'])]) assert.equal(p().target,null)
})
test('slot moves, storage, external and other ACEs stay independent',()=>{
  const state=setup()
  let s=action(state,{...add('P',{brand:'eSUN',variant:'PLA+'}),location:'ace2-3'})
  s=action(s,add('U',{brand:'X',material:'PC',variant:'PC'}))
  assert.equal(dryingPlan(s,1).loaded,0)
  assert.equal(dryingPlan(s,2).target,50)
  const r=s.reels.find(x=>x.code==='P')
  r.location='ace1-4'
  assert.equal(dryingPlan(s,2).loaded,0)
  assert.equal(dryingPlan(s,1).slots[3].status,'within')
  r.override='external'
  assert.equal(dryingPlan(s,1).target,null)
  r.location='external'
  assert.equal(dryingPlan(s,1).loaded,0)
})
