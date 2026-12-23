import React, { useRef, useState } from 'react';
import { Avatar } from './bots';
import { CAREER_KEY, achievements, tournaments, loadProgress, startMatch, cancelMatch, finishMatch, isUnlocked } from './career-state';
import './career.css';

export function useCareer() {
  const [progress,setProgress]=useState(()=>loadProgress(localStorage));
  const current=useRef(progress);
  function update(transform) {
    const next=transform(current.current);
    if(next===current.current) return false;
    current.current=next;
    try { localStorage.setItem(CAREER_KEY,JSON.stringify(next)); } catch {}
    setProgress(next);
    return true;
  }
  return {progress,start:id=>update(p=>startMatch(p,id)),cancel:()=>update(cancelMatch),finish:(id,result)=>update(p=>finishMatch(p,id,result))};
}
export function Career({progress,bots,onStart,onClose,onResume}) {
  const completed=tournaments.filter(t=>t.rounds.every(id=>progress.defeated.includes(id))).length;
  const {stats,last}=progress;
  const activeBot=bots.find(b=>b.id===progress.active?.botId);
  const lastBot=bots.find(b=>b.id===last?.botId);
  return <section className="career-page" aria-label="Шахматная карьера">
    <div className="career-hero">
      <div><p className="career-kicker">Chess Forge • Арена</p><h1>Шахматная карьера</h1><p>Побеждайте в турнирах, открывайте новых соперников и собирайте награды. Каждый тур проходит в режиме «Вызов».</p></div>
      <button onClick={onClose} className="career-close" aria-label="Закрыть карьеру">×</button>
      <div className="career-rating"><span>Рейтинг</span><strong>{progress.rating}</strong><small>Рекорд {progress.peak}</small></div>
    </div>
    <div className="career-stats">
      {[['Партий',stats.games],['Побед',stats.wins],['Поражений',stats.losses],['Ничьих',stats.draws],['Кубков',`${completed} / ${tournaments.length}`]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    {last&&<div className="career-update">Последняя партия · {lastBot?.label} · {({win:'Победа',loss:'Поражение',draw:'Ничья'})[last.result]} <strong className={last.delta<0?'negative':''}>{last.delta>0?'+':''}{last.delta} Elo</strong></div>}
    {activeBot&&<div className="career-update">Незавершённая партия с {activeBot.label}{onResume&&<button onClick={onResume}>Продолжить</button>}</div>}
    <div className="career-heading"><h2>Турниры</h2><p>{progress.defeated.length} из {tournaments.flatMap(t=>t.rounds).length} соперников побеждены</p></div>
    <div className="career-tournaments">
      {tournaments.map((tournament,index)=>{const wins=tournament.rounds.filter(id=>progress.defeated.includes(id)).length;return <article className={'career-tournament '+(wins===tournament.rounds.length?'complete':'')} key={tournament.id}>
        <div className="career-tournament-top"><span className="career-trophy">{['🥉','🥈','🥇','♛'][index]}</span><div><h3>{tournament.title}</h3><p>{tournament.reward}</p></div><b>{wins}/{tournament.rounds.length}</b></div>
        <div className="career-progress" role="progressbar" aria-label={tournament.title} aria-valuenow={wins} aria-valuemax={tournament.rounds.length}><i style={{width:100*wins/tournament.rounds.length+'%'}}/></div>
        {tournament.rounds.map((id,roundIndex)=>{const bot=bots.find(b=>b.id===id);if(!bot)return null;const unlocked=isUnlocked(progress,id),won=progress.defeated.includes(id),boss=roundIndex===tournament.rounds.length-1;return <div className={'career-round'+(boss?' boss':'')} key={id}><Avatar bot={bot}/><div><small>{boss?'★ Босс':`Тур ${roundIndex+1}`}</small><strong>{bot.label}</strong><span>{bot.displayElo||bot.elo} Elo{won?' · Побеждён':''}</span></div><button disabled={!unlocked||Boolean(progress.active)} onClick={()=>onStart(id)}>{!unlocked?'Закрыто':won?'Реванш':'Играть'}</button></div>})}
      </article>})}
    </div>
    <div className="career-heading"><h2>Достижения</h2><p>{progress.earned.length} из {achievements.length} открыто</p></div>
    <div className="career-achievements">{achievements.map(a=><div key={a.id} className={progress.earned.includes(a.id)?'earned':''}><span aria-hidden="true">{a.icon}</span><div><strong>{a.title}</strong><p>{a.description}</p></div>{progress.earned.includes(a.id)&&<b aria-label="Получено">✓</b>}</div>)}</div>
  </section>;
}
