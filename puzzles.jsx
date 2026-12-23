import React,{useEffect,useRef,useState} from 'react';
import {Chess} from 'chess.js';
import {Chessground} from 'chessground';
const positions=[
 ['Последняя горизонталь','6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1'],
 ['Ферзь и король','7k/8/5KQ1/8/8/8/8/8 w - - 0 1'],
 ['Слон и ладья','7k/6pp/8/8/8/3B4/8/4R1K1 w - - 0 1'],
 ['Удар чёрных','8/8/8/8/8/5kq1/8/7K b - - 0 1'],
 ['Диагональная атака','6k1/5ppp/8/8/8/7Q/8/6K1 w - - 0 1'],
 ['Детский мат','r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'],
 ['Атака с открытой линии','6k1/5ppp/8/8/8/2B5/8/4R1K1 w - - 0 1'],
 ['Ферзь на восьмой','6k1/5ppp/8/8/8/2Q5/8/6K1 w - - 0 1'],
 ['Мат на первой','4r1k1/8/8/8/8/8/5PPP/6K1 b - - 0 1'],
 ['Ферзь на краю','k7/8/1QK5/8/8/8/8/8 w - - 0 1']
];
export function Coordinates({orientation='w'}){return <div className="board-coordinates" aria-hidden="true">{Array.from({length:8},(_,i)=><span key={'r'+i} className={'rank-label '+(i%2?'light-ink':'dark-ink')} style={{top:(i*12.5)+'%'}}>{orientation==='w'?8-i:i+1}</span>)}{Array.from({length:8},(_,i)=><span key={'f'+i} className={'file-label '+(i%2?'dark-ink':'light-ink')} style={{left:(i*12.5)+'%'}}>{'abcdefgh'[orientation==='w'?i:7-i]}</span>)}</div>}
export function Mark({square,orientation,kind,children,title}){if(!square)return null;let x=square.charCodeAt(0)-97,y=8-Number(square[1]);if(orientation==='b'){x=7-x;y=7-y}return <span title={title} className={'square-mark '+kind} style={{left:(x*12.5+11.5)+'%',top:(y*12.5+1.6)+'%'}}>{children}</span>}
export function Puzzle({onExit}){
 const bank=positions.filter(([,fen])=>{try{return new Chess(fen).moves().some(m=>m.endsWith('#'))}catch{return false}});
 const [i,setI]=useState(0),[solved,setSolved]=useState(()=>{try{return JSON.parse(localStorage.getItem('forge-puzzles')||'[]')}catch{return[]}}),[state,setState]=useState('ready'),[hint,setHint]=useState(false),[version,setVersion]=useState(0);
 const ref=useRef(null),ground=useRef(null),game=useRef(new Chess(bank[0][1])),current=useRef({}),orientation=bank[i][1].split(' ')[1];
 const reset=(n)=>{game.current=new Chess(bank[n][1]);setI(n);setState('ready');setHint(false);setVersion(v=>v+1)};
 current.current={i,state,solved,orientation};
 function move(from,to){const g=game.current;let m;try{m=g.move({from,to,promotion:'q'})}catch{return}
 if(g.isCheckmate()){setState('solved');setSolved(s=>{const n=[...new Set([...s,current.current.i])];localStorage.setItem('forge-puzzles',JSON.stringify(n));return n});setHint(false)}
 else {g.undo();setState('wrong')}
 setVersion(v=>v+1)}
 useEffect(()=>{ground.current=Chessground(ref.current,{coordinates:false,animation:{enabled:true,duration:135},movable:{free:false,showDests:true,events:{after:move}}});return()=>ground.current?.destroy()},[]);
 useEffect(()=>{const g=game.current,dests=new Map();if(state!=='solved')g.moves({verbose:true}).forEach(m=>{if(!dests.has(m.from))dests.set(m.from,[]);dests.get(m.from).push(m.to)});ground.current?.set({fen:g.fen(),orientation:orientation==='w'?'white':'black',turnColor:g.turn()==='w'?'white':'black',check:g.isCheck(),movable:{free:false,color:state==='solved'?undefined:orientation==='w'?'white':'black',dests,events:{after:move}},draggable:{enabled:state!=='solved'}});const solution=hint&&g.moves({verbose:true}).find(m=>m.san.endsWith('#'));ground.current?.setAutoShapes(solution?[{orig:solution.from,dest:solution.to,brush:'green'}]:[])},[version,state,hint,i]);
 return <main className="puzzle-main"><section className="arena"><div className="arena-head"><div><h1>{bank[i][0]}</h1><p>Мат в один ход · {orientation==='w'?'Белые':'Чёрные'} начинают</p></div><span className="puzzle-count">{i+1} / {bank.length}</span></div><div className="board-surface"><div className="board" ref={ref}/><Coordinates orientation={orientation}/></div><div className="board-tools"><button onClick={()=>reset(i)}>↶ Сначала</button><button onClick={()=>setHint(h=>!h)}>✦ Подсказка</button><button onClick={()=>reset((i+1)%bank.length)}>Следующая</button></div></section><aside><div className="panel puzzle-panel"><div className="panel-head"><div><span className="eyebrow">ТРЕНИРОВКА</span><h2>Тактические задачи</h2></div></div><div className="puzzle-progress"><strong>{solved.length} из {bank.length} решено</strong><div><i style={{width:solved.length/bank.length*100+'%'}}/></div></div><div className={'puzzle-feedback '+state}><strong>{state==='solved'?'✓ Отлично! Мат.':state==='wrong'?'Не совсем. Попробуй ещё.':'Найдите решающий ход'}</strong><p>{state==='solved'?'Переходи к следующей задаче.':'Выбери фигуру и поставь мат за один ход.'}</p></div><div className="puzzle-list">{bank.map(([name],n)=><button key={n} className={n===i?'current':''} onClick={()=>reset(n)}><span>{solved.includes(n)?'✓':'◇'}</span><span>{name}</span></button>)}</div><div className="panel-actions"><button className="primary" onClick={()=>reset((i+1)%bank.length)}>Следующая задача</button><button className="resign" onClick={onExit}>Вернуться к партии</button></div></div></aside></main>
}
