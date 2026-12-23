import React from 'react';
import {Chess} from 'chess.js';
import {badgeTitle,badgeClass,centipawns,readLine} from './review';
import './analysis-ui.css';

const pieceNames = {p:'пешка',n:'конь',b:'слон',r:'ладья',q:'ферзь',k:'король'};
const captureNames = {p:'пешку',n:'коня',b:'слона',r:'ладью',q:'ферзя',k:'короля'};
const describeMove = move => {
 if(move.san.endsWith('#'))return `${move.san} ставит мат.`;
 if(move.captured)return `${move.san} забирает ${captureNames[move.captured]} на ${move.to}${move.san.includes('+')?' и объявляет шах':''}.`;
 if(move.san.includes('+'))return `${move.san} объявляет шах и заставляет короля защищаться.`;
 if(move.san.startsWith('O-O'))return `${move.san} уводит короля под защиту и выводит ладью в игру.`;
 if(move.promotion)return `${move.san} превращает пешку в фигуру.`;
 return `${move.san}: ${pieceNames[move.piece]} занимает поле ${move.to}.`;
};

export function TrainerPanel({fen,best,pv=[],evaluation,thinking,level='standard',onLevel}){
 const line = best ? readLine(fen,pv[0]===best?pv:[best]) : [];
 const move = line[0], reply = line[1], next = line[2];
 let targets=[];
 if(move){
  const after=new Chess(move.after);
  targets=after.board().flat().filter(p=>p&&p.color!==move.color&&p.type!=='k'&&after.attackers(p.square,move.color).includes(move.to));
 }
 const mate=evaluation?.type==='mate';
 const side=new Chess(fen).turn();
 const winning=mate&&Math.sign(evaluation.value)===(side==='w'?1:-1);
 return <section className="forge-trainer" aria-label="Шахматный тренер">
  <div className="forge-analysis-heading"><strong>Тренер Stockfish</strong><select aria-label="Уровень помощи" value={level} onChange={e=>onLevel(e.target.value)}><option value="minimal">Минимум</option><option value="standard">Стандарт</option><option value="detailed">Подробно</option></select></div>
  {!move?<p>{thinking?'Движок ищет продолжение…':'Запросите подсказку для текущей позиции.'}</p>:<>
   <p>{mate?(winning?`Есть форсированный мат за ${Math.abs(evaluation.value)} ход(а).`:`Соперник имеет форсированный мат за ${Math.abs(evaluation.value)} ход(а).`):`Рекомендация движка: ${move.san}.`}</p>
   {level!=='minimal'&&<><p>{describeMove(move)} {targets.length>0&&`Атакует ${targets.map(p=>`${captureNames[p.type]} на ${p.square}`).join(', ')}.`}</p>{reply&&<p>Ожидаемый ответ соперника — {reply.san}. {reply.captured||reply.san.includes('+')?describeMove(reply):''}</p>}</>}
   {level==='detailed'&&<>{next&&<p>После ответа: {describeMove(next)}{next.captured?' Это тактическая возможность в рассчитанном варианте.':''}</p>}<p className="forge-variation">{line.map(m=>m.san).join(' · ')}</p><small>Показан основной вариант Stockfish. Соперник может выбрать другое легальное продолжение.</small></>}
  </>}
 </section>;
}

function EvaluationGraph({evaluations,ply,total,onSeek}){
 const width=320,height=108,pad=8,mid=height/2;
 const x=i=>pad+i/Math.max(1,total)*(width-2*pad);
 const y=e=>mid-Math.tanh(centipawns(e)/500)*(mid-pad);
 const series=evaluations.map((e,i)=>`${x(i)},${y(e)}`).join(' ');
 return <div className="forge-evaluation-graph">
  <div className="forge-analysis-heading"><strong>Оценка позиции</strong><small>Белые / чёрные</small></div>
  <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="График оценки партии">
   <rect x={pad} y={pad} width={width-2*pad} height={mid-pad} fill="#afb1ba" opacity=".1"/>
   <rect x={pad} y={mid} width={width-2*pad} height={mid-pad} fill="#080914" opacity=".35"/>
   <path d={`M${pad} ${mid}H${width-pad}`} stroke="#737387" strokeDasharray="4 4"/>
   {series&&<polyline points={series} fill="none" stroke="#bcaaf8" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>}
   <path d={`M${x(ply)} ${pad}V${height-pad}`} stroke="#f1eafd" opacity=".7"/>
   {evaluations[ply]&&<circle cx={x(ply)} cy={y(evaluations[ply])} r="4" fill="#f1eafd"/>}
  </svg>
  <input aria-label="Ход на графике оценки" type="range" min="0" max={total} value={ply} onChange={e=>onSeek(+e.target.value)}/>
 </div>;
}

export function ReviewPanel({review,history,ply,onSeek}){
 const selected=review?.details?.[ply], move=history[ply-1];
 const evaluations=review?.evaluations||[];
 const alternative=selected&&move?readLine(move.before,selected.bestLine):[];
 const current=evaluations[ply];
 const reply=selected&&move?readLine(move.after,selected.playedLine):[];
 const counts=Object.fromEntries(Object.keys(badgeTitle).map(b=>[b,{w:0,b:0}]));
 for(const [index,detail] of Object.entries(review?.details||{})){
  const color=history[+index-1]?.color;if(color)counts[detail.badge][color]++;
 }
 return <section className="forge-review" aria-label="Разбор партии">
  <div className="forge-accuracy">{['w','b'].map(c=><div key={c}><span>{c==='w'?'Белые':'Чёрные'} · точность</span><strong>{review?.accuracy?.[c]!=null?review.accuracy[c].toFixed(1)+'%':'—'}</strong></div>)}</div>
  <div className="review-progress" role="status">{review?.error||(review?.complete?'Обзор готов · Stockfish':`Анализ ${review?.done||0} / ${history.length}`)}<div><i style={{width:100*(review?.done||0)/Math.max(1,history.length)+'%'}}/></div></div>
  <EvaluationGraph evaluations={evaluations} ply={ply} total={history.length} onSeek={onSeek}/>
  <div className="forge-review-move">
   <div className="forge-analysis-heading"><strong>{move?`${Math.floor((ply-1)/2)+1}${move.color==='w'?'.':'…'} ${move.san}`:'Начальная позиция'}</strong>{current&&<b>{current.type==='mate'?`${current.score>0?'+':'−'}М${Math.abs(current.score)}`:`${current.score>=0?'+':''}${(current.score/100).toFixed(2)}`}</b>}</div>
   {selected?<><div className="forge-move-label"><span className={'forge-review-badge '+badgeClass[selected.badge]}>{selected.badge}</span><strong>{badgeTitle[selected.badge]}</strong></div>
    <p>{selected.badge==='!!'?'Ход допускает взятие более ценной фигуры, сохраняя оценку в рассчитанном варианте.':selected.badge==='!'?'Движок выделяет этот ход: альтернативное продолжение имеет существенно худшую оценку.':selected.badge==='★'?'Оптимальное или практически равноценное продолжение.':selected.badge==='✓'?'Ход сохраняет хорошие практические шансы.':selected.badge==='×'?'Был рассчитан тактический вариант, дававший заметно лучшие шансы.':'По результатам расчёта ход ухудшил оценку позиции.'}</p>
    {alternative.length>0&&<p>Лучшее продолжение: <strong>{alternative.map(m=>m.san).slice(0,5).join(' · ')}</strong>. {describeMove(alternative[0])}</p>}
    {['?!','?','??','×'].includes(selected.badge)&&reply.length>0&&<p>После сыгранного хода: <strong>{reply.map(m=>m.san).slice(0,5).join(' · ')}</strong>. {describeMove(reply[0])}{reply[2]&&(reply[2].captured||/[+#]/.test(reply[2].san))?' Затем '+describeMove(reply[2]):''}</p>}
    <small>Потеря оценки: {(selected.loss/100).toFixed(2)} пешки · глубина {selected.depth}</small></>:<p>{ply===0?'Выберите ход для разбора.':'Ожидается результат анализа выбранного хода.'}</p>}
  </div>
  <div className="forge-review-counts"><span>Качество ходов</span><span>♔</span><span>♚</span>{Object.keys(badgeTitle).map(b=><React.Fragment key={b}><span><i className={'forge-review-badge '+badgeClass[b]}>{b}</i>{badgeTitle[b]}</span><b>{counts[b].w}</b><b>{counts[b].b}</b></React.Fragment>)}</div>
  <small>Точность вычисляется из изменения вероятности выигрыша по оценкам Stockfish. Гениальные ходы определяются по эвристике жертвы; оценка может уточняться на большей глубине.</small>
 </section>;
}

