import {Chess} from 'chess.js';

const pieceValue = {p:1,n:3,b:3,r:5,q:9,k:0};
const uci = move => move.from + move.to + (move.promotion || '');
export const centipawns = e => e.type === 'mate' ? Math.sign(e.score) * 1500 : Math.max(-1500,Math.min(1500,e.score));
const chance = cp => 100 / (1 + Math.exp(-cp / 250));

export const badgeTitle = {'!!':'Гениальный ход','!':'Отличный ход','★':'Лучший ход','✓':'Хороший ход','?!':'Неточность','?':'Ошибка','??':'Зевок','×':'Упущенная возможность'};
export const badgeClass = {'!!':'brilliant','!':'great','★':'best','✓':'good','?!':'inaccuracy','?':'mistake','??':'blunder','×':'missed'};

export function readLine(fen, pv = []) {
 const position = new Chess(fen);
 const moves = [];
 for (const step of pv) {
  try { moves.push(position.move({from:step.slice(0,2),to:step.slice(2,4),promotion:step[4]})); }
  catch { break; }
 }
 return moves;
}

export function classifyMove(move, before, after) {
 const sign = move.color === 'w' ? 1 : -1;
 const start = centipawns(before) * sign;
 const finish = centipawns(after) * sign;
 const loss = Math.max(0,start-finish);
 const chanceLoss = Math.max(0,chance(start)-chance(finish));
 const best = before.best === uci(move);
 const nearBest = best || loss <= 18;
 const bestLine = readLine(move.before,before.pv);
 const response = readLine(move.after,after.pv)[0];
 const sacrifice = nearBest && start > -100 && loss <= 50 && response?.captured &&
  response.to === move.to && pieceValue[response.captured] >= (pieceValue[move.captured] || 0) + 2 &&
  pieceValue[response.captured] >= 3;
 const gap = before.second ? chance(start)-chance(centipawns(before.second)*sign) : 0;
 const missedMate = before.type === 'mate' && start > 0 && after.type !== 'mate' && finish <= 500;
 const missed = !best && (missedMate || (chanceLoss >= 12 && start >= 100 && finish <= 50 &&
  bestLine.some(m => m.captured || /[+#]/.test(m.san))));
 let badge;
 if (sacrifice) badge = '!!';
 else if (nearBest && gap >= 12 && loss < 50) badge = '!';
 else if (nearBest) badge = '★';
 else if (missed) badge = '×';
 else if (chanceLoss >= 22 || (loss >= 280 && chanceLoss >= 8)) badge = '??';
 else if (chanceLoss >= 10 || (loss >= 140 && chanceLoss >= 5)) badge = '?';
 else if (chanceLoss >= 4 || (loss >= 60 && chanceLoss >= 2)) badge = '?!';
 else badge = '✓';
 return {badge,loss,chanceLoss,best:before.best,bestLine:before.pv||[],playedLine:after.pv||[],score:after.score,type:after.type,
  depth:Math.min(before.depth,after.depth),accuracy:Math.round(100*Math.exp(-chanceLoss/35)*10)/10};
}

export function reviewGame(history,onUpdate,createWorker=()=>new Worker(new URL(import.meta.env.BASE_URL+'engine/stockfish-19-lite-single.js',window.location.href))) {
 let cancelled=false,worker,index=0,timer,lines={};
 const positions=[], results=[], badges={}, details={}, scores={w:[],b:[]};
 if(history.length){
  const game=new Chess(history[0].before);
  positions.push({fen:game.fen(),terminal:game.isGameOver()});
  for(const move of history){
   game.move({from:move.from,to:move.to,promotion:move.promotion});
   positions.push({fen:game.fen(),terminal:game.isGameOver()});
  }
 }
 const emit=(error='')=>onUpdate({badges:{...badges},details:{...details},evaluations:[...results],
  accuracy:Object.fromEntries(['w','b'].map(c=>[c,scores[c].length?Math.round(scores[c].reduce((a,b)=>a+b,0)/scores[c].length*10)/10:null])),
  done:Math.min(history.length,Math.max(0,index-1)),total:history.length,complete:index>=positions.length,error});
 function dispose(){clearTimeout(timer);worker?.terminate()}
 function fail(error){if(!cancelled){dispose();cancelled=true;emit(error)}}
 function arm(){clearTimeout(timer);timer=setTimeout(()=>fail('Stockfish не ответил вовремя. Повторите анализ.'),30000)}
 function accept(e){
  if(cancelled)return;
  results.push(e);
  if(index>0){
   const move=history[index-1], detail=classifyMove(move,results[index-1],e);
   badges[index]=detail.badge; details[index]=detail; scores[move.color].push(detail.accuracy);
  }
  index++;emit();next();
 }
 function next(){
  if(cancelled)return;
  if(index>=positions.length){dispose();return}
  const {fen,terminal}=positions[index];
  if(terminal){
   const p=new Chess(fen);
   accept(p.isCheckmate()?{type:'mate',score:p.turn()==='w'?-1:1,depth:11,best:'',pv:[]}:{type:'cp',score:0,depth:11,best:'',pv:[]});return;
  }
  lines={};arm();worker.postMessage('position fen '+fen);worker.postMessage('go depth 11 movetime 1200');
 }
 emit();if(!positions.length)return()=>{};
 try {
  worker=createWorker();
  worker.onmessage=e=>{
   if(cancelled)return;
   const line=String(e.data);
   if(line==='uciok'){
    worker.postMessage('setoption name Skill Level value 20');
    worker.postMessage('setoption name Hash value 16');
    worker.postMessage('setoption name MultiPV value 2');
    worker.postMessage('isready');arm();return;
   }
   if(line==='readyok'){next();return}
   if(line.startsWith('info ') && !/\b(?:upperbound|lowerbound)\b/.test(line)){
    const d=line.match(/\bdepth (\d+)/),s=line.match(/\bscore (cp|mate) (-?\d+)/),p=line.match(/\bpv (.+)/);
    if(d&&s&&p){const pv=p[1].trim().split(/\s+/),rank=Number(line.match(/\bmultipv (\d+)/)?.[1]||1);
     lines[rank]={depth:+d[1],type:s[1],score:Number(s[2])*(positions[index].fen.split(' ')[1]==='w'?1:-1),best:pv[0],pv};}
   }
   if(line.startsWith('bestmove')){
    const best=line.split(' ')[1];const primary=Object.values(lines).find(l=>l.best===best)||lines[1];
    if(!primary){fail('Не удалось оценить позицию');return}
    accept({...primary,best,second:lines[2]?.depth===primary.depth?lines[2]:null});
   }
  };
  worker.onerror=()=>fail('Движок недоступен');arm();worker.postMessage('uci');
 }catch{fail('Движок недоступен')}
 return()=>{cancelled=true;dispose()};
}
