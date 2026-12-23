import React,{useState,useRef} from 'react';
import './bot-editor.css';
export const categories=[
 {id:'beginner',title:'Новички',range:'250–800'},{id:'casual',title:'Любители',range:'1000–1400'},{id:'advanced',title:'Продвинутые',range:'1500–2000'},{id:'master',title:'Мастера',range:'2200–2600'},{id:'special',title:'Особые',range:''},{id:'custom',title:'Мои боты',range:''}
];
export const personalities=[
 {id:'borya',label:'Борис',elo:250,flag:'🇧🇬',avatar:'🐥',accent:'#d6af57',category:'beginner',skill:0,depth:4,multi:5,style:'random',desc:'Добрый новичок. Любит пешки, иногда забывает о ферзе и искренне радуется хорошим ходам соперника.'},
 {id:'rami',label:'Рами',elo:400,flag:'🇯🇴',avatar:'🦝',accent:'#be886c',category:'beginner',skill:1,depth:5,multi:5,style:'trade',desc:'Обожает размены. Если можно убрать ещё одну фигуру с доски, он с радостью это сделает.'},
 {id:'milo',label:'Мило',elo:800,flag:'🇮🇹',avatar:'🐱',accent:'#9cae77',category:'beginner',skill:4,depth:6,multi:3,style:'balanced',desc:'Спокойный любитель, изучает шахматные основы и не прочь проверить твою защиту.'},
 {id:'luna',label:'Луна',elo:1100,flag:'🇫🇷',avatar:'🦊',accent:'#d78754',category:'casual',skill:6,depth:7,multi:3,style:'balanced',desc:'Любознательная и осторожная. Развивает фигуры и ищет удобный момент для атаки.'},
 {id:'jack',label:'Джек',elo:1300,flag:'🇺🇸',avatar:'🦅',accent:'#6d9fc7',category:'casual',skill:8,depth:8,multi:5,style:'queen',desc:'Дерзкий атакующий. Рано выводит ферзя и охотится за слабостями около короля.'},
 {id:'aurelio',label:'Аурелио',elo:1500,flag:'🇪🇸',avatar:'🦁',accent:'#c19d67',category:'advanced',skill:11,depth:10,multi:3,style:'position',desc:'Строгий стратег. Ценит центр, развитие, безопасного короля и крепкую пешечную структуру.'},
 {id:'iris',label:'Ирис',elo:1600,flag:'🇨🇦',avatar:'🦋',accent:'#b28bc2',category:'advanced',skill:12,depth:11,multi:4,style:'tactics',desc:'Тактик с острым зрением. Ищет шахи, вилки, связки и внезапные жертвы.'},
 {id:'victor',label:'Виктор',elo:1800,flag:'🇳🇱',avatar:'🐘',accent:'#81a8b7',category:'advanced',skill:15,depth:12,multi:2,style:'endgame',desc:'Терпеливый мастер окончаний. Любит превращать небольшое преимущество в победу.'},
 {id:'leon',label:'Леон',elo:2300,flag:'🇵🇱',avatar:'🦉',accent:'#b5a992',category:'master',skill:19,depth:16,multi:1,style:'master',desc:'Хладнокровный мастер. Наказывает ошибки и рассчитывает длинные варианты.'},
 {id:'atlas',label:'Атлас',elo:2600,flag:'🌐',avatar:'🤖',accent:'#88adb1',category:'master',skill:20,depth:19,multi:1,style:'master',desc:'Точный вычислитель. Спокойно анализирует все серьёзные угрозы.'},
 {id:'voidcat',label:'Профессор Мур',elo:2650,displayElo:'???',flag:'🌙',avatar:'🐈‍⬛',accent:'#ae8fc6',category:'special',skill:20,depth:23,multi:1,style:'cat',desc:'Загадочный чёрный кот. Говорит о судьбе, времени и бесконечной доске. Играет на предельной практической мощности Stockfish.'}
];
export const playModes=[{id:'challenge',label:'Вызов',crowns:3,description:'Без подсказок и отмены хода'},{id:'friendly',label:'Дружеский',crowns:2,description:'Подсказки и отмена хода доступны'},{id:'assisted',label:'С помощью',crowns:1,description:'Оценка позиции и лучшие ходы'}];
export const emoji=['🐱','🐯','🐺','🐉','🦉','🐸','🤖','🧙','👾','🦊','🐻','🐙'];
export const flagOptions=['🌐','🇷🇺','🇧🇬','🇺🇸','🇮🇹','🇫🇷','🇩🇪','🇪🇸','🇵🇱','🇯🇵','🇬🇧','🇨🇦'];
const portraitIds=['borya','rami','milo','luna','jack','aurelio','iris','victor','leon','atlas','voidcat'];
export function Avatar({bot,size='normal'}){const idx=portraitIds.indexOf(bot.id);return <span className={'bot-portrait '+size+(idx>=0?' illustrated':'')} style={{'--bot-accent':bot.accent||'#a7bd85',...(idx>=0?{'--sprite-x':(idx%4)*100/3+'%','--sprite-y':Math.floor(idx/4)*50+'%'}:{})}} aria-label={bot.label}>{idx<0&&(bot.avatarImage?<img src={bot.avatarImage} alt="" decoding="async"/>:bot.avatar)}</span>}
export function Crowns({count=0}){return <span className="crowns" aria-label={count+' из 3 корон'}>{[0,1,2].map(n=><span key={n} className={n<count?'earned':''}>♛</span>)}</span>}
export function speech(bot,event,detail=''){
 const custom=bot.lines?.[event];
 if(typeof custom==='string'&&custom.trim())return custom.trim();
 if(bot.style==='cat'){const lines={hello:['Мяу. Все дороги ведут к одному последнему ходу.','Вечность умещается в шестидесяти четырёх клетках.'],opening:['Первый шаг по бездне. Любопытно.','Дебют — пролог к неизбежному.'],check:['Шах? Даже тень умеет кусаться.'],queen:['Ферзь исчез. Но пустота тоже имеет силу.'],blunder:['Ты оставил дверь открытой. Сквозь неё входит тишина.'],win:['Твой король уснул. Время снова моё.'],loss:['Сегодня ты обманул саму судьбу. Мяу.'],draw:['Два бесконечных пути сошлись в ничьей.'],reply:['Пешки шепчут мне секреты.','Терпение — ещё одна фигура.']};const a=lines[event]||lines.reply;return a[Math.floor(Math.random()*a.length)]}
 const common={hello:['Привет! Удачной партии.','Отлично, сыграем!'],opening:detail?['Интересный выбор: '+detail+'. Посмотрим!']:['Так начинается наша история!'],check:['Ого, шах! Нужно защищаться.'],queen:['Мой ферзь! Вот это поворот.'],blunder:['Кажется, у меня появился шанс.'],win:['Хорошая партия! Сыграем ещё?'],loss:['Отлично сыграно, поздравляю!'],draw:['Равная игра. Хорошая партия!'],reply:['Посмотрим, что дальше.']};
 const own={random:{hello:['Привет-привет! Я пока учусь!'],check:['Ой! А король так умеет?'],blunder:['Ой, кажется, я нашёл ход!'],loss:['Вау! Ты здорово играешь!'],reply:['Мои пешки сегодня в хорошем настроении!']},trade:{hello:['Привет. Давай упростим позицию!'],reply:['Размен — это искусство.'],queen:['Ну, ферзей больше нет. Чудесно!']},queen:{hello:['Готов к быстрой атаке?'],opening:['Ферзь уже хочет в бой!'],reply:['Слабая пешка рядом с королём — моя любимая цель.']},position:{hello:['Сосредоточься на центре. Удачи.'],reply:['Позиция говорит сама за себя.']},tactics:{hello:['Ищи вилки и связки!'],blunder:['Комбинация уже видна.'],reply:['У каждой фигуры есть скрытая угроза.']},endgame:{hello:['Партия решается не только в дебюте.'],reply:['В окончании каждый темп важен.']},master:{hello:['Начнём. Точность важнее скорости.'],blunder:['Эта неточность может стоить партии.'],reply:['Рассчитываю варианты.']}};
 const a=own[bot.style]?.[event]||common[event]||common.reply;return a[Math.floor(Math.random()*a.length)]
}
export function BotPicker({bots,selected,setSelected,mode,setMode,crowns,side,setSide,timeId,setTimeId,controls,onStart,onCreate,onEdit,onClose}){
 const bot=bots[selected]||bots[0];const [open,setOpen]=useState(()=>new Set(typeof window!=='undefined'&&window.innerWidth>1000?categories.map(c=>c.id):['beginner',bot.category]));
 function toggle(id){setOpen(o=>{const n=new Set(o);n.has(id)?n.delete(id):n.add(id);return n})}
 return <div className="panel bot-picker"><div className="picker-head"><h2>Выбери соперника</h2><button className="small-button" onClick={onClose} title="Настройки партии">⚙</button></div>
 <div className="bot-feature" style={{'--bot-accent':bot.accent}}><Avatar bot={bot} size="large"/><div className="bot-feature-copy"><h3>{bot.label} <span>{bot.flag}</span></h3><div className="feature-rating"><div className="bot-rating">{bot.displayElo||bot.elo} Elo</div><Crowns count={crowns[bot.id]?.crowns||0}/>{crowns[bot.id]?.wins>0&&<small className="win-stat">Побед: {crowns[bot.id].wins}</small>}</div><p>{bot.desc}</p>{bot.category==='custom'&&onEdit&&<button className="edit-bot-action" onClick={()=>onEdit(bot)}>Редактировать бота</button>}</div></div>
 <div className="bot-catalog">{categories.map(cat=>{const list=bots.map((b,i)=>({b,i})).filter(({b})=>b.category===cat.id);return <div className={'bot-category-row '+(open.has(cat.id)?'category-open':'category-closed')} key={cat.id}><button className="accordion" aria-expanded={open.has(cat.id)} onClick={()=>toggle(cat.id)}><span className="category-chevron">{open.has(cat.id)?'⌄':'›'}</span><span>{cat.title} <small className="category-count">({list.length})</small><small className="category-range">{cat.range?' '+cat.range:''}</small></span></button>{open.has(cat.id)&&<div className="bot-tiles" style={{'--tile-count':Math.min(3,Math.max(1,list.length+(cat.id==='custom'?1:0)))}}>{list.map(({b,i})=><button key={b.id} className={'bot-tile '+(selected===i?'picked':'')} onClick={()=>setSelected(i)} title={b.label+' · '+(b.displayElo||b.elo)+' Elo'}><Avatar bot={b}/><span className="tile-copy"><strong>{b.label}</strong><small>{b.displayElo||b.elo}</small></span>{crowns[b.id]?.crowns>0&&<b className="mini-crown">♛ {crowns[b.id].crowns}</b>}</button>)}{cat.id==='custom'&&<button className="bot-tile add-bot" onClick={onCreate}><span>＋</span><strong>Создать бота</strong></button>}</div>}</div>})}</div>
 <div className="bot-mode-wrap"><div className="bot-modes">{playModes.map(m=><button key={m.id} className={mode===m.id?'chosen':''} aria-pressed={mode===m.id} title={m.description} onClick={()=>setMode(m.id)}><strong>{m.label}</strong><span className="mode-reward"><span>♛</span> +{m.crowns}</span><small>{m.description}</small></button>)}</div><div className="bot-options"><label>Цвет:</label><div className="choices">{[['w','Белые','♔'],['b','Чёрные','♚'],['random','Случайный','◐']].map(([v,l,icon])=><button key={v} title={l} className={side===v?'chosen':''} onClick={()=>setSide(v)}><span className="color-radio"/><span className="color-label">{l}</span><span className="color-icon">{icon}</span></button>)}</div><label title="Контроль времени">Время:</label><select value={timeId} onChange={e=>setTimeId(+e.target.value)}>{controls.map((t,i)=><option value={i} key={i}>{t.label}</option>)}</select></div><button className="primary" onClick={onStart}>Играть с {bot.id==='borya'?'Борисом':bot.label}</button></div></div>
}
const styles=[['balanced','Сбалансированный'],['aggressive','Агрессивный'],['position','Позиционный'],['defensive','Защитный'],['random','Новичок'],['trade','Размены'],['queen','Атака ферзём'],['tactics','Тактический'],['endgame','Эндшпиль'],['cat','Загадочный'],['master','Мастер']];
const lineFields=[['hello','Приветствие'],['opening','Начало партии'],['check','Шах'],['queen','Потеря ферзя'],['blunder','Ошибка соперника'],['reply','Во время партии'],['win','Победа бота'],['loss','Поражение бота'],['draw','Ничья']];
async function avatarData(file){
 if(!file.type.startsWith('image/')||file.size>10*1024*1024)throw new Error('Выберите изображение до 10 МБ');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const side=Math.min(img.naturalWidth,img.naturalHeight);
  if(!side)throw new Error('Не удалось открыть изображение');
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=192;
  canvas.getContext('2d').drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,192,192);
  return canvas.toDataURL('image/webp',.8);
 }finally{URL.revokeObjectURL(url)}
}
export function CreateBot({bot,onSave,onClose}){
 const [label,setLabel]=useState(bot?.label||''),[elo,setElo]=useState(bot?.elo||1200),[avatar,setAvatar]=useState(bot?.avatar||'🐉'),[avatarImage,setAvatarImage]=useState(bot?.avatarImage||''),[flag,setFlag]=useState(bot?.flag||'🌐'),[style,setStyle]=useState(bot?.style||'balanced'),[desc,setDesc]=useState(bot?.desc||''),[lines,setLines]=useState(bot?.lines||{}),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const uploadVersion=useRef(0);
 const preview={id:bot?.id||'custom-preview',label,avatar,avatarImage,accent:bot?.accent||'#8ab895'};
 async function upload(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const version=++uploadVersion.current;setError('');setLoading(true);
  try{const data=await avatarData(file);if(version===uploadVersion.current)setAvatarImage(data)}catch(error){if(version===uploadVersion.current)setError(error.message||'Не удалось загрузить изображение')}
  finally{if(version===uploadVersion.current)setLoading(false)}
 }
 function save(e){
  e.preventDefault();const n=label.trim();if(!n||loading)return;
  const strength=Math.max(0,Math.min(20,Math.round((elo-250)/120)));
  const savedLines=Object.fromEntries(lineFields.map(([key])=>[key,(lines[key]||'').trim()]).filter(([,value])=>value));
  onSave({...bot,id:bot?.id||'custom-'+(globalThis.crypto?.randomUUID?.()||Date.now()),label:n,elo:+elo,flag,avatar,avatarImage,accent:preview.accent,category:'custom',skill:strength,depth:Math.max(3,Math.min(20,Math.round(elo/150))),multi:strength<10?5:3,style,desc:desc.trim()||'Твой уникальный шахматный соперник.',lines:savedLines});
 }
 return <div className="modal-backdrop" onClick={onClose}><div className="modal create-bot forge-bot-editor" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label={bot?'Редактор бота':'Создать бота'}>
  <button className="modal-close" onClick={onClose} aria-label="Закрыть">×</button><h2>{bot?'Редактор бота':'Создать своего бота'}</h2>
  <form onSubmit={save}>
   <div className="bot-editor-profile"><Avatar bot={preview} size="large"/><div><strong>{label.trim()||'Новый соперник'}</strong><p>{elo} Elo · {styles.find(([id])=>id===style)?.[1]}</p></div></div>
   <label htmlFor="bot-name">Имя</label><input id="bot-name" maxLength={24} required value={label} onChange={e=>setLabel(e.target.value)} placeholder="Имя соперника"/>
   <label>Аватар</label><div className="avatar-options">{emoji.map(a=><button type="button" className={!avatarImage&&a===avatar?'chosen':''} aria-label={a} key={a} onClick={()=>{uploadVersion.current++;setLoading(false);setAvatar(a);setAvatarImage('');setError('')}}>{a}</button>)}</div>
   <label className="bot-upload-label">{loading?'Обработка изображения…':'Загрузить свой аватар'}<input type="file" accept="image/*" onChange={upload}/></label>{error&&<p role="alert" className="bot-upload-error">{error}</p>}
   <label>Флаг</label><div className="avatar-options">{flagOptions.map(a=><button type="button" className={a===flag?'chosen':''} key={a} onClick={()=>setFlag(a)}>{a}</button>)}</div>
   <label htmlFor="bot-rating">Сила · {elo} Elo (ориентир)</label><input id="bot-rating" type="range" min="250" max="2700" step="50" value={elo} onChange={e=>setElo(+e.target.value)}/>
   <label htmlFor="bot-style">Стиль игры</label><select id="bot-style" value={style} onChange={e=>setStyle(e.target.value)}>{styles.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
   <label htmlFor="bot-description">Описание характера</label><textarea id="bot-description" maxLength={180} value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Характер и манера игры"/>
   <details className="bot-lines"><summary>Индивидуальные реплики</summary><p>Бот использует ваши реплики в подходящие моменты партии.</p>{lineFields.map(([key,title])=><div key={key}><label htmlFor={'bot-line-'+key}>{title}</label><input id={'bot-line-'+key} maxLength={180} value={lines[key]||''} onChange={e=>setLines(l=>({...l,[key]:e.target.value}))} placeholder="Стандартная реплика"/></div>)}</details>
   <button className="primary" disabled={loading||!label.trim()} type="submit">{bot?'Сохранить изменения':'Добавить в мои боты'}</button>
  </form></div></div>;
}
