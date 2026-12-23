import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {Chess} from 'chess.js';
import {reviewGame} from '../review.js';
import {initialProgress,startMatch,finishMatch,isUnlocked,loadProgress,tournaments} from '../career-state.js';
import {selectBotMove} from '../bot-engine.js';

test('career unlocks rounds and persists one result per match',()=>{
 let progress=initialProgress();
 assert.equal(isUnlocked(progress,'rami'),false);
 for(const id of tournaments.flatMap(t=>t.rounds)){
  assert.equal(isUnlocked(progress,id),true);
  progress=startMatch(progress,id);
  progress=finishMatch(progress,id,'win');
  progress=loadProgress({getItem:()=>JSON.stringify(progress)});
  assert.equal(finishMatch(progress,id,'win'),progress);
 }
 assert.equal(progress.stats.wins,11);
 assert.equal(progress.earned.includes('legend'),true);
 assert.ok(progress.rating>600);
});

test('custom bot styles select legal moves from Stockfish lines',()=>{
 const chess=new Chess();
 const lines={1:{best:'e2e4',score:20,type:'cp',depth:8,rank:1},2:{best:'d2d4',score:15,type:'cp',depth:8,rank:2}};
 for(const style of ['aggressive','defensive','position','balanced']){
  const move=selectBotMove({category:'custom',elo:1600,style},chess.fen(),lines,'e2e4');
  assert.ok(chess.moves({verbose:true}).some(m=>m.from+m.to===move));
 }
});

test('real Stockfish detects a forced mate and blunder in Fool’s Mate',{timeout:35000},async()=>{
 const chess=new Chess();
 for(const san of ['f3','e5','g4','Qh4#'])chess.move(san);
 const createWorker=()=>{
  const processPath=fileURLToPath(new URL('../node_modules/stockfish/bin/stockfish-19-lite-single.js',import.meta.url));
  const child=spawn(process.execPath,[processPath],{stdio:['pipe','pipe','pipe']});
  const reader=createInterface({input:child.stdout});
  const worker={postMessage:s=>child.stdin.write(s+'\n'),terminate:()=>{reader.close();child.kill()}};
  reader.on('line',line=>worker.onmessage?.({data:line}));
  child.on('error',()=>worker.onerror?.());
  return worker;
 };
 let cancel;
 try {
  const review=await new Promise((resolve,reject)=>{
   cancel=reviewGame(chess.history({verbose:true}),result=>{
    if(result.error)reject(new Error(result.error));
    if(result.complete)resolve(result);
   },createWorker);
  });
  assert.equal(review.done,4);
  assert.ok(['??','×'].includes(review.badges[3]));
  assert.equal(review.evaluations.at(-1).type,'mate');
  assert.ok(review.accuracy.w<review.accuracy.b);
 } finally {cancel?.()}
});
