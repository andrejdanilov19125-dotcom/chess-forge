import {Chess} from 'chess.js';
const material={p:1,n:3,b:3,r:5,q:9,k:0};
const cp=e=>e.type==='mate'?(e.score>0?1200:-1200):Math.max(-1200,Math.min(1200,e.score));
export function reviewGame(history,onUpdate){
 let cancelled=false,worker,results=[],lastInfo=null,index=0;const badges={},details={},scores={w:[],b:[]};
 const positions=history.length?[history[0].before,...history.map(m=>m.after)]:[];
 const emit=(error='')=>onUpdate({badges:{...badges},details:{...details},accuracy:Object.fromEntries(['w','b'].map(c=>[c,scores[c].length?Math.round(scores[c].reduce((a,b)=>a+b,0)/scores[c].length*10)/10:null])),done:Math.max(0,index-1),total:history.length,complete:index>=positions.length,error});
 function accept(e){if(cancelled)return;results[index]=e;if(index>0){const m=history[index-1],prev=results[index-1],sign=m.color==='w'?1:-1;const loss=Math.max(0,(cp(prev)-cp(e))*sign);const uci=m.from+m.to+(m.promotion||'');const best=prev.best===uci;const opponent=history[index];const sacrifice=best&&loss<=35&&opponent?.captured&&opponent.to===m.to&&material[opponent.captured]-(material[m.captured]||0)>=2&&cp(e)*sign>=-50;
 const badge=sacrifice?'!!':loss>=180?'??':loss>=65?'?':best||loss<=18?'!':'';
 if(badge)badges[index]=badge;details[index]={badge,loss,best:prev.best,score:e.score,type:e.type,depth:e.depth};scores[m.color].push(100*Math.exp(-loss/200));}
 index++;emit();next()}
 function next(){if(cancelled)return;if(index>=positions.length){worker?.terminate();return}
 const p=new Chess(positions[index]);if(p.isCheckmate()){accept({type:'mate',score:p.turn()==='w'?-1:1,depth:10,best:''});return}
 if(p.isDraw()){accept({type:'cp',score:0,depth:10,best:''});return}
 lastInfo=null;worker.postMessage('position fen '+positions[index]);worker.postMessage('go depth 10')}
 emit();if(!positions.length)return()=>{};
 try{worker=new Worker(new URL(import.meta.env.BASE_URL+'engine/stockfish-19-lite-single.js',window.location.href));worker.onmessage=e=>{const line=String(e.data);if(line==='uciok'){worker.postMessage('setoption name Skill Level value 20');worker.postMessage('setoption name Hash value 24');worker.postMessage('isready')}
 if(line==='readyok'){next();return}if(line.startsWith('info ')){const d=line.match(/\bdepth (\d+)/),s=line.match(/\bscore (cp|mate) (-?\d+)/),p=line.match(/\bpv (.+)/);if(d&&s&&p)lastInfo={depth:+d[1],type:s[1],score:Number(s[2])*(positions[index].split(' ')[1]==='w'?1:-1),best:p[1].split(' ')[0]}}
 if(line.startsWith('bestmove')){if(!lastInfo){emit('Не удалось оценить позицию');worker.terminate();return}accept({...lastInfo,best:line.split(' ')[1]})}};worker.onerror=()=>{emit('Движок недоступен');worker.terminate()};worker.postMessage('uci')}catch{emit('Движок недоступен')}
 return()=>{cancelled=true;worker?.terminate()}
}
export const badgeTitle={'!!':'Бриллиантовый (эвристика жертвы)','!':'Отличный ход','?':'Неточность','??':'Зевок'};
export const badgeClass={'!!':'brilliant','!':'great','?':'inaccuracy','??':'blunder'};
