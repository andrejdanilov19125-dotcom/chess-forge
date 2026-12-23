import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const endpoint=process.argv[2];
if(!endpoint)throw new Error('Provide the public Worker URL');
const room=randomBytes(16).toString('hex');
const white=randomBytes(32).toString('hex'),black=randomBytes(32).toString('hex');
async function request(command,expected=200){
 const response=await fetch(`${endpoint.replace(/\/$/,'')}/rooms/${room}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(15000)});
 assert.equal(response.status,expected,await response.clone().text());
 return response.json();
}
const created=await request({token:white,action:'create',seconds:300,increment:0,color:'w'});
assert.equal(created.status,'waiting');
const joined=await request({token:black,action:'join'});
assert.equal(joined.status,'playing');
await request({token:white,action:'move',round:joined.round,ply:0,from:'e2',to:'e5'},400);
const move=await request({token:white,action:'move',round:joined.round,ply:0,from:'e2',to:'e4'});
assert.equal(move.turn,'b');
const reconnect=await request({token:black,action:'state'});
assert.equal(reconnect.fen,move.fen);
const end=await request({token:black,action:'resign',round:joined.round,ply:1});
assert.equal(end.result.winner,'w');
console.log('Public Worker verified: room creation, joining, legality, move sync, reconnect, resignation.');
