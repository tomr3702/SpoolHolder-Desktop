// Test fixtures only. The production server never imports tests.
import {change,fresh} from '../state.mjs'
import {installed} from '../web/guide.js'
export const action=(s,a)=>change(s,[a])
export const setup=(aces=2,kit=true)=>action(fresh(),{type:'setup',aces,mode:aces?'ace':'external',kit,installed:0.4})
export const example=(extra={})=>({brand:'Anycubic',material:'PLA',variant:'PLA+',colour:'Blue',
  hex:'#003594',printerHex:'#003594',finish:'solid',bands:[],ace:'compatible',notes:'',...extra})
export const add=(code,details={})=>({type:'add',details:example(details),code,left:100,life:'new',
  note:'',override:null,location:'storage'})
export const values={nozzle:217,bed:55,first:220,firstBed:55}
export const accept=(s)=>({type:'settings',id:s.profiles[0].id,assembly:installed(s).id,kind:'accepted',
  plate:'Textured PEI',values})
