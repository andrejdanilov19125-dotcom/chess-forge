import {Chess} from 'chess.js';
const val={p:1,n:3,b:3,r:5,q:9,k:0};
const uci=m=>m.from+m.to+(m.promotion||'');
const cp=l=>l.type==='mate'?(l.score>0?10000:-10000):l.score;
function styleBonus(style,g,m){
 if(style==='aggressive'){
  const enemy=g.turn()==='w'?'b':'w';
  const king=g.board().flat().find(p=>p?.type==='k'&&p.color===enemy)?.square;
  const distance=king?Math.max(Math.abs(king.charCodeAt(0)-m.to.charCodeAt(0)),Math.abs(+king[1]-+m.to[1])):8;
  return (/[+#]/.test(m.san)?42:0)+(m.captured?18+3*val[m.captured]:0)+(m.piece!=='k'&&distance<3?22:0);
 }
 if(style==='defensive'){
  const enemy=g.turn()==='w'?'b':'w',own=g.turn();
  const threatened=g.isAttacked(m.from,enemy);
  g.move(m);
  const safe=!g.isAttacked(m.to,enemy)||g.isAttacked(m.to,own);
  const exposure=g.moves({verbose:true}).reduce((max,next)=>Math.max(max,next.captured?val[next.captured]-val[next.piece]:0),0);
  g.undo();
  return (m.san.startsWith('O-O')?45:0)+(threatened&&safe?25:0)+(safe?14:0)-12*exposure;
 }
 return 0;
}
export function selectBotMove(bot,fen,lines,fallback){
 const g=new Chess(fen),moves=g.moves({verbose:true}),side=g.turn()==='w'?1:-1;
 if(!moves.length)return fallback;
 const byUci=Object.fromEntries(moves.map(m=>[uci(m),m])),ranked=Object.values(lines||{}).filter(l=>byUci[l.best]).sort((a,b)=>a.rank-b.rank);
 const top=ranked[0],base=top?cp(top)*side:0;
 // A low-Elo custom opponent occasionally overlooks a move; reduce this as strength increases.
 if(bot.category==='custom'&&bot.elo<1000&&Math.random()<.35*(1000-bot.elo)/750){return uci(moves[Math.floor(Math.random()*moves.length)])}
 if(bot.style==='random'){if(Math.random()<.22)return uci(moves[Math.floor(Math.random()*moves.length)]);const opts=ranked.slice(0,5);if(opts.length)return opts[Math.floor(Math.random()*opts.length)].best}
 const opening=Number(fen.split(' ')[5])<=5;
 if(bot.style==='queen'&&opening){const targets=g.turn()==='w'?['h5','f3','b3']:['h4','f6','b6'];const qs=moves.filter(m=>m.piece==='q'&&targets.includes(m.to));if(qs.length&&Math.random()<.88)return uci(qs[0])}
 if(bot.style==='trade'&&Math.random()<.75){const captures=moves.filter(m=>m.captured);if(captures.length){captures.sort((a,b)=>(val[b.captured]||0)-(val[a.captured]||0));return uci(captures[Math.floor(Math.random()*Math.min(3,captures.length))])}}
 if(!top)return fallback;
 if(bot.style==='master'||bot.style==='cat'||bot.style==='endgame'&&g.board().flat().filter(Boolean).length<14)return top.best;
 // Use alternatives from the same completed search depth when available.
 const candidates=bot.category==='custom'&&top.depth!=null?ranked.filter(l=>l.depth===top.depth):ranked;
 if(bot.category==='custom'&&bot.elo>=1500&&top.type==='mate'&&base>0)return top.best;
 const allowed=candidates.filter(l=>base-cp(l)*side<=(bot.elo<900?220:bot.elo<1450?100:45));
 const scored=allowed.map(l=>{const m=byUci[l.best];let bonus=styleBonus(bot.style,g,m);if(bot.style==='tactics')bonus+=(m.san.includes('+')?25:0)+(m.captured?12:0);if(bot.style==='position')bonus+=(['d4','e4','d5','e5','c3','f3','c6','f6'].includes(m.to)?18:0)+(m.san.includes('O-O')?32:0);if(bot.style==='trade')bonus+=m.captured?35:0;return {l,s:cp(l)*side+bonus+Math.random()*(bot.elo<900?100:bot.elo<1450?45:12)}});
 scored.sort((a,b)=>b.s-a.s);return scored[0]?.l.best||top.best;
}
