import React,{useEffect,useRef,useState} from 'react';
import {Chess} from 'chess.js';
import {Chessground} from 'chessground';
import './online.css';

const colors={w:'white',b:'black'};
const initial = new URLSearchParams(location.search);
const storageKey='forge-online-session';
function savedSession(){try{return JSON.parse(localStorage.getItem(storageKey))||{}}catch{return {}}}
function identifier(bytes){return Array.from(crypto.getRandomValues(new Uint8Array(bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
export function onlineRoomFromUrl(){return /^[a-f0-9]{32}$/.test(initial.get('room')||'')}
function serverURL(value){const url=new URL(value);if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))) throw new Error('Укажите HTTPS-адрес сервера');if(url.username||url.password||url.search||url.hash)throw new Error('Некорректный адрес сервера');return url.href.replace(/\/$/,'')}
function clock(ms){const s=Math.ceil(Math.max(0,ms)/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
const reasons={mate:'Мат',timeout:'Время вышло',resign:'Сдача',agreement:'Согласованная ничья',stalemate:'Пат',draw:'Ничья по правилам'};
export function Online({onClose,onReview}){
 const [saved]=useState(savedSession),[endpoint,setEndpoint]=useState(initial.get('server')||saved.endpoint||import.meta.env.VITE_ONLINE_URL||'https://chess-forge-online.chess-forge.workers.dev'),[room,setRoom]=useState(initial.get('room')||saved.room||''),[session,setSession]=useState(null),[view,setView]=useState(null),[error,setError]=useState(''),[connection,setConnection]=useState(''),[control,setControl]=useState('300:0'),[desired,setDesired]=useState('w'),[busy,setBusy]=useState(false),[promotion,setPromotion]=useState(null),[elapsed,setElapsed]=useState(0);
 const board=useRef(null),cg=useRef(null),latest=useRef(null),locking=useRef(false),revision=useRef(0),received=useRef(0);
 function update(data,s){received.current=Date.now();setElapsed(0);setView(data);setSession(s);setConnection('Подключено');try{localStorage.setItem(storageKey,JSON.stringify(s))}catch{}}
 async function request(s,action,extra={}){
  const res=await fetch(`${s.endpoint}/rooms/${s.room}`,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({token:s.token,action,...extra}),signal:AbortSignal.timeout(8000)});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Ошибка сервера');return data;
 }
 async function connect(which){
  if(locking.current)return;locking.current=true;revision.current++;setBusy(true);setError('');
  try{
   const url=serverURL(endpoint),id=which==='create'?identifier(16):room.trim().toLowerCase();if(!/^[a-f0-9]{32}$/.test(id))throw new Error('Введите код комнаты');
   const existing=savedSession(),s={endpoint:url,room:id,token:existing.room===id&&existing.endpoint===url?existing.token:identifier(32)};
   const [seconds,increment]=control.split(':').map(Number);
   const data=await request(s,which,{seconds,increment,color:desired});setRoom(id);update(data,s);
  }catch(e){setError(e.message||'Нет соединения с сервером')}
  finally{locking.current=false;setBusy(false)}
 }
 async function send(action,extra={}){
  const l=latest.current;if(!l?.session||locking.current)return;locking.current=true;revision.current++;setBusy(true);setError('');
  try{const data=await request(l.session,action,{round:l.view.round,ply:l.view.moves.length,...extra});update(data,l.session)}catch(e){setError(e.message);cg.current?.set({fen:l.view.fen})}finally{locking.current=false;setBusy(false)}
 }
 useEffect(()=>{
  if(!session)return;let cancelled=false;let timer;
  async function poll(){if(cancelled)return;if(!locking.current){const snapshot=revision.current;try{const data=await request(session,'state');if(!cancelled&&snapshot===revision.current&&!locking.current)update(data,session)}catch{if(!cancelled&&snapshot===revision.current&&!locking.current)setConnection('Переподключение…')}}if(!cancelled)timer=setTimeout(poll,document.hidden?4000:1000)}
  timer=setTimeout(poll,1000);return()=>{cancelled=true;clearTimeout(timer)};
 },[session]);
 useEffect(()=>{const timer=setInterval(()=>setElapsed(Date.now()-received.current),150);return()=>clearInterval(timer)},[]);
 useEffect(()=>{if(onlineRoomFromUrl()&&endpoint)connect('join');else if(saved.room&&room===saved.room&&endpoint)connect('join')},[]);
 function moved(from,to){const l=latest.current;if(!l?.view)return;cg.current?.set({fen:l.view.fen});const game=new Chess(l.view.fen);const moves=game.moves({verbose:true}).filter(m=>m.from===from&&m.to===to);if(moves.some(m=>m.promotion))setPromotion({from,to});else if(moves.length)send('move',{from,to})}
 latest.current={view,session};
 useEffect(()=>{if(!view||!board.current||cg.current)return;cg.current=Chessground(board.current,{coordinates:true,animation:{enabled:true,duration:150},movable:{free:false,events:{after:moved}},drawable:{enabled:true}});return()=>{cg.current?.destroy();cg.current=null}},[!!view]);
 useEffect(()=>{if(!view||!cg.current)return;const game=new Chess(view.fen),canMove=view.status==='playing'&&view.turn===view.color&&!busy&&!promotion&&connection==='Подключено',dests=new Map();if(canMove)for(const m of game.moves({verbose:true})){if(!dests.has(m.from))dests.set(m.from,[]);if(!dests.get(m.from).includes(m.to))dests.get(m.from).push(m.to)};const last=view.moves.at(-1);cg.current.set({fen:view.fen,turnColor:colors[view.turn],orientation:colors[view.color],lastMove:last?[last.from,last.to]:undefined,check:game.isCheck()?colors[view.turn]:false,movable:{free:false,color:canMove?colors[view.color]:undefined,dests,events:{after:moved}},premovable:{enabled:false},draggable:{enabled:!!canMove},selectable:{enabled:!!canMove}})},[view,busy,connection,promotion]);
 function leave(){try{const url=new URL(location.href);url.searchParams.delete('room');url.searchParams.delete('server');history.replaceState(null,'',url)}catch{}onClose?.()}
 async function copy(){const link=new URL(location.href);link.searchParams.set('room',session.room);link.searchParams.set('server',session.endpoint);try{await navigator.clipboard.writeText(link.href);setError('Ссылка скопирована')}catch{setError(link.href)}}
 function reset(){revision.current++;setView(null);setSession(null);setRoom('');setError('');try{localStorage.removeItem(storageKey)}catch{}}
 const showTime=color=>view?.seconds?clock(view.clocks[color]-(view.status==='playing'&&view.turn===color?elapsed:0)):'∞';
 function player(color,label){return <div className={'player '+(view?.status==='playing'&&view.turn===color?'active':'')}><div className="avatar">{color==='w'?'♔':'♚'}</div><div className="player-info"><strong>{label}</strong><span>{color==='w'?'Белые':'Чёрные'}</span></div><div className="clock">{showTime(color)}</div></div>}
 return <main className="online-layout"><section><div className="arena-head"><div><h1>Игра с другом</h1><p>Приватная шахматная комната</p></div><button className="small-button" aria-label="Назад" onClick={leave}>←</button></div>{view?<>{player(view.color==='w'?'b':'w','Соперник')}<div className="board-frame"><div className="board" ref={board}/></div>{player(view.color,'Вы')}</>:<div className="online-preview" aria-hidden="true">♚ <span>♔</span></div>}</section><aside className="panel online-panel"><h2>{view?'Комната':'Подключение'}</h2>{!view?<><label>Адрес игрового сервера<input value={endpoint} onChange={e=>setEndpoint(e.target.value)} placeholder="https://…workers.dev" type="url"/></label><p>Для онлайн-игры нужен запущенный сервер Chess Forge.</p><label>Контроль времени<select value={control} onChange={e=>setControl(e.target.value)}>{[['60:0','1 минута'],['180:2','3+2'],['300:0','5 минут'],['600:0','10 минут'],['900:10','15+10'],['0:0','Без времени']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Цвет<select value={desired} onChange={e=>setDesired(e.target.value)}><option value="w">Белые</option><option value="b">Чёрные</option></select></label><button className="primary" disabled={busy||!endpoint} onClick={()=>connect('create')}>Создать комнату</button><label>Код комнаты<input value={room} onChange={e=>setRoom(e.target.value)} placeholder="Код из приглашения"/></label><button disabled={busy||!endpoint||!room} onClick={()=>connect('join')}>Присоединиться</button></>:<><p className="online-status" role="status">{connection}</p><div className="online-result">{view.status==='waiting'?'Ожидание друга':view.status==='finished'?`${view.result.winner?view.result.winner==='w'?'Белые победили':'Чёрные победили':'Ничья'} · ${reasons[view.result.reason]}`:view.turn===view.color?'Ваш ход':'Ход соперника'}</div><button onClick={copy}>Скопировать приглашение</button>{view.status==='playing'&&<><button disabled={busy||view.draw===view.color} onClick={()=>send('draw')}>{view.draw===view.color?'Предложение отправлено':view.draw?'Принять ничью':'Предложить ничью'}</button>{view.draw&&view.draw!==view.color&&<button disabled={busy} onClick={()=>send('decline')}>Отклонить ничью</button>}<button disabled={busy} onClick={()=>{if(confirm('Сдаться в этой партии?'))send('resign')}}>Сдаться</button></>}{view.status==='finished'&&<button className="primary" disabled={busy||view.rematch===view.color} onClick={()=>send('rematch')}>{view.rematch===view.color?'Ожидание реванша':view.rematch?'Принять реванш':'Предложить реванш'}</button>}{view.status==='finished'&&view.moves.length>0&&<button onClick={()=>{try{const url=new URL(location.href);url.searchParams.delete('room');url.searchParams.delete('server');history.replaceState(null,'',url)}catch{}onReview?.(view.pgn)}}>Разобрать партию</button>}<p className="online-pgn">{view.pgn.replace(/\[[^\]]+\]/g,'').trim()||'Ходы появятся здесь'}</p><button disabled={busy} onClick={reset}>Другая комната</button></>}{error&&<p role="status" className="online-message">{error}</p>}</aside>{promotion&&<div className="modal-backdrop"><div className="modal"><h2>Превращение пешки</h2><div className="online-promote">{['q','r','b','n'].map((p,i)=><button key={p} onClick={()=>{send('move',{...promotion,promotion:p});setPromotion(null)}}>{['♛','♜','♝','♞'][i]}</button>)}</div><button onClick={()=>setPromotion(null)}>Отмена</button></div></div>}</main>
}
