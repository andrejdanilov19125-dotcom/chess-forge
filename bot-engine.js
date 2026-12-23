import {Chess} from 'chess.js';
const val={p:1,n:3,b:3,r:5,q:9,k:0};
const uci=m=>m.from+m.to+(m.promotion||'');
const cp=l=>l.type==='mate'?(l.score>0?10000:-10000):l.score;
export function selectBotMove(bot,fen,lines,fallback){
 const g=new Chess(fen),moves=g.moves({verbose:true}),side=g.turn()==='w'?1:-1;
 if(!moves.length)return fallback;
 const byUci=Object.fromEntries(moves.map(m=>[uci(m),m])),ranked=Object.values(lines||{}).filter(l=>byUci[l.best]).sort((a,b)=>a.rank-b.rank);
 const top=ranked[0],base=top?cp(top)*side:0;
 if(bot.style==='random'){if(Math.random()<.22)return uci(moves[Math.floor(Math.random()*moves.length)]);const opts=ranked.slice(0,5);if(opts.length)return opts[Math.floor(Math.random()*opts.length)].best}
 const opening=Number(fen.split(' ')[5])<=5;
 if(bot.style==='queen'&&opening){const targets=g.turn()==='w'?['h5','f3','b3']:['h4','f6','b6'];const qs=moves.filter(m=>m.piece==='q'&&targets.includes(m.to));if(qs.length&&Math.random()<.88)return uci(qs[0])}
 if(bot.style==='trade'&&Math.random()<.75){const captures=moves.filter(m=>m.captured);if(captures.length){captures.sort((a,b)=>(val[b.captured]||0)-(val[a.captured]||0));return uci(captures[Math.floor(Math.random()*Math.min(3,captures.length))])}}
 if(!top)return fallback;
 if(bot.style==='master'||bot.style==='cat'||bot.style==='endgame'&&g.board().flat().filter(Boolean).length<14)return top.best;
 const allowed=ranked.filter(l=>base-cp(l)*side<=(bot.elo<900?220:bot.elo<1450?100:45));
 const scored=allowed.map(l=>{const m=byUci[l.best];let bonus=0;if(bot.style==='tactics')bonus+=(m.san.includes('+')?25:0)+(m.captured?12:0);if(bot.style==='position')bonus+=(['d4','e4','d5','e5','c3','f3','c6','f6'].includes(m.to)?18:0)+(m.san.includes('O-O')?32:0);if(bot.style==='trade')bonus+=m.captured?35:0;return {l,s:cp(l)*side+bonus+Math.random()*(bot.elo<900?100:bot.elo<1450?45:12)}});
 scored.sort((a,b)=>b.s-a.s);return scored[0]?.l.best||top.best;
}
