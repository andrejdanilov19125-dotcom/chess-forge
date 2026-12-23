export const CAREER_KEY = 'forge-career-v1';
export const tournaments = [
  { id: 'bronze', title: 'Кубок новичков', reward: 'Бронзовый кубок', rounds: ['borya', 'rami', 'milo'] },
  { id: 'silver', title: 'Кубок мастеров дебюта', reward: 'Серебряный кубок', rounds: ['luna', 'jack', 'aurelio'] },
  { id: 'gold', title: 'Кубок стратегов', reward: 'Золотой кубок', rounds: ['iris', 'victor', 'leon'] },
  { id: 'legend', title: 'Гран-при Chess Forge', reward: 'Корона легенды', rounds: ['atlas', 'voidcat'] }
];
const opponents = tournaments.flatMap(t => t.rounds);
const elo = { borya:250, rami:400, milo:800, luna:1100, jack:1300, aurelio:1500, iris:1600, victor:1800, leon:2300, atlas:2600, voidcat:2650 };
export const achievements = [
  { id:'first', icon:'♙', title:'Первый шаг', description:'Завершить первую партию', earned:p=>p.stats.games>=1 },
  { id:'winner', icon:'♞', title:'Первая победа', description:'Выиграть партию', earned:p=>p.stats.wins>=1 },
  { id:'bronze', icon:'🥉', title:'Кубок новичков', description:'Победить в первом турнире', earned:p=>tournaments[0].rounds.every(id=>p.defeated.includes(id)) },
  { id:'silver', icon:'🥈', title:'Кубок мастеров дебюта', description:'Победить во втором турнире', earned:p=>tournaments[1].rounds.every(id=>p.defeated.includes(id)) },
  { id:'gold', icon:'🥇', title:'Кубок стратегов', description:'Победить в третьем турнире', earned:p=>tournaments[2].rounds.every(id=>p.defeated.includes(id)) },
  { id:'veteran', icon:'♜', title:'Ветеран', description:'Завершить 20 партий', earned:p=>p.stats.games>=20 },
  { id:'streak', icon:'✦', title:'Серия побед', description:'Выиграть три партии подряд', earned:p=>p.stats.bestStreak>=3 },
  { id:'legend', icon:'♛', title:'Легенда Chess Forge', description:'Победить финального босса', earned:p=>p.defeated.includes('voidcat') }
];
export const initialProgress = () => ({ rating:600, peak:600, stats:{games:0,wins:0,losses:0,draws:0,streak:0,bestStreak:0}, defeated:[], earned:[], active:null, last:null, rounds:{} });
export function loadProgress(storage) {
  try {
    const stored = JSON.parse(storage.getItem(CAREER_KEY));
    if (!stored || !Number.isFinite(stored.rating)) return initialProgress();
    const base=initialProgress();
    return {...base,...stored,stats:{...base.stats,...stored.stats}, defeated:Array.isArray(stored.defeated)?stored.defeated:[], earned:Array.isArray(stored.earned)?stored.earned:[], rounds:stored.rounds&&typeof stored.rounds==='object'?stored.rounds:{} };
  } catch { return initialProgress(); }
}
export function isUnlocked(progress, botId) {
  const index=opponents.indexOf(botId);
  return index>=0 && (index===0 || opponents.slice(0,index).every(id=>progress.defeated.includes(id)));
}
export function startMatch(progress, botId, now=Date.now()) {
  if (!isUnlocked(progress,botId)) return progress;
  return {...progress,active:{botId,started:now}};
}
export function cancelMatch(progress) {
  return progress.active ? {...progress,active:null} : progress;
}
export function finishMatch(progress,botId,result) {
  if (progress.active?.botId!==botId || !['win','loss','draw'].includes(result)) return progress;
  const score=result==='win'?1:result==='draw'?.5:0;
  const expectation=1/(1+10**((elo[botId]-progress.rating)/400));
  const rating=Math.max(100,Math.round(progress.rating+32*(score-expectation)));
  const stats={...progress.stats,games:progress.stats.games+1};
  stats[result==='win'?'wins':result==='loss'?'losses':'draws']++;
  stats.streak=result==='win'?stats.streak+1:0;
  stats.bestStreak=Math.max(stats.bestStreak,stats.streak);
  const round={wins:0,losses:0,draws:0,...progress.rounds[botId]};
  round[result==='win'?'wins':result==='loss'?'losses':'draws']++;
  const next={...progress,rating,peak:Math.max(progress.peak,rating),stats,active:null,defeated:result==='win'&&!progress.defeated.includes(botId)?[...progress.defeated,botId]:progress.defeated,rounds:{...progress.rounds,[botId]:round},last:{botId,result,delta:rating-progress.rating}};
  next.earned=achievements.filter(a=>a.earned(next)).map(a=>a.id);
  return next;
}
