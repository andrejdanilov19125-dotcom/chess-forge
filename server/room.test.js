import {test} from 'node:test';
import assert from 'node:assert/strict';
import {executeRoom} from './room.js';
import {GameRoom} from './worker.js';
const white='a'.repeat(64),black='b'.repeat(64),stranger='c'.repeat(64);
function room(){let state;function run(token,action,extra={},time=1000){const result=executeRoom(state,{token,action,round:state?.round,ply:state?.moves.length,...extra},time);state=result.state;return result.view}return {run}};
test('private rooms, legal moves, authoritative clocks, reconnect',()=>{
 const {run}=room();assert.equal(run(white,'create',{seconds:180,increment:2}).status,'waiting');assert.equal(run(black,'join').status,'playing');
 assert.throws(()=>run(stranger,'join'),/занята/);assert.throws(()=>run(stranger,'state'),/запрещён/);assert.throws(()=>run(black,'move',{from:'e7',to:'e5'}),/очередь/);assert.throws(()=>run(white,'move',{from:'e2',to:'e5'}),/Нелегальный/);
 const move=run(white,'move',{from:'e2',to:'e4'},6000);assert.equal(move.clocks.w,177000);assert.equal(move.turn,'b');assert.equal(run(black,'state',{},8000).clocks.b,178000);assert.equal(run(white,'join',{},9000).fen,move.fen);assert.throws(()=>run(black,'move',{from:'e7',to:'e5',ply:0}),/изменилась/);
 assert.equal(run(black,'draw').draw,'b');assert.equal(run(white,'decline').draw,null);run(white,'draw');assert.equal(run(black,'draw').result.reason,'agreement');assert.equal(run(white,'rematch').rematch,'w');const rematch=run(black,'rematch');assert.equal(rematch.color,'w');assert.equal(rematch.round,2);assert.equal(rematch.moves.length,0);assert.equal(run(white,'resign').result.winner,'w');
});
test('flag fall follows server time even during disconnect',()=>{const {run}=room();run(white,'create',{seconds:60,increment:0});run(black,'join');assert.deepEqual(run(black,'state',{},61000).result,{winner:'b',reason:'timeout'})});
test('checkmate is recognized by chess.js',()=>{const {run}=room();run(white,'create',{seconds:0,increment:0});run(black,'join');run(white,'move',{from:'f2',to:'f3'});run(black,'move',{from:'e7',to:'e5'});run(white,'move',{from:'g2',to:'g4'});assert.deepEqual(run(black,'move',{from:'d8',to:'h4'}).result,{winner:'b',reason:'mate'})});
test('room worker persists state and serializes simultaneous joins',async()=>{const db=new Map();const worker=new GameRoom({storage:{get:async k=>db.get(k),put:async(k,v)=>db.set(k,v)}});const req=(token,action,extra={})=>worker.fetch(new Request('https://test',{method:'POST',body:JSON.stringify({token,action,...extra})}));assert.equal((await req(white,'create',{seconds:300,increment:0})).status,200);const joined=await Promise.all([req(black,'join'),req(stranger,'join')]);assert.deepEqual(joined.map(r=>r.status).sort(),[200,409]);const restored=new GameRoom({storage:{get:async k=>db.get(k),put:async(k,v)=>db.set(k,v)}});const res=await restored.fetch(new Request('https://test',{method:'POST',body:JSON.stringify({token:white,action:'state'})}));assert.equal((await res.json()).status,'playing');});
