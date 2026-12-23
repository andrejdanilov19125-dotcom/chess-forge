import React,{useEffect,useState} from 'react';
import './pwa.css';

const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;

export function usePwa(){
  const [prompt,setPrompt]=useState(null);
  const [installed,setInstalled]=useState(standalone);
  const [offlineReady,setOfflineReady]=useState(false);
  const [updateReady,setUpdateReady]=useState(false);
  const [fullscreen,setFullscreen]=useState(Boolean(document.fullscreenElement));
  useEffect(()=>{
    const acceptPrompt=event=>{event.preventDefault();setPrompt(event);};
    const appInstalled=()=>{setInstalled(true);setPrompt(null);};
    const fullscreenChanged=()=>setFullscreen(Boolean(document.fullscreenElement));
    const display=window.matchMedia('(display-mode: standalone)');
    const displayChanged=()=>setInstalled(standalone());
    window.addEventListener('beforeinstallprompt',acceptPrompt);
    window.addEventListener('appinstalled',appInstalled);
    document.addEventListener('fullscreenchange',fullscreenChanged);
    display.addEventListener('change',displayChanged);
    if(import.meta.env.PROD&&'serviceWorker' in navigator){
      navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
        const checkUpdate=()=>setUpdateReady(Boolean(registration.waiting&&navigator.serviceWorker.controller));
        const watch=worker=>worker?.addEventListener('statechange',checkUpdate);
        watch(registration.installing);
        registration.addEventListener('updatefound',()=>watch(registration.installing));
        let controlled=Boolean(navigator.serviceWorker.controller);
        navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled)setUpdateReady(true);controlled=true;});
        checkUpdate();
        navigator.serviceWorker.ready.then(()=>setOfflineReady(true));
      }).catch(console.warn);
    }
    return()=>{
      window.removeEventListener('beforeinstallprompt',acceptPrompt);
      window.removeEventListener('appinstalled',appInstalled);
      document.removeEventListener('fullscreenchange',fullscreenChanged);
      display.removeEventListener('change',displayChanged);
    };
  },[]);
  async function install(){
    if(!prompt)return;
    await prompt.prompt();
    const choice=await prompt.userChoice;
    if(choice.outcome==='accepted')setInstalled(true);
    setPrompt(null);
  }
  async function toggleFullscreen(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}
  }
  return {installed,canInstall:Boolean(prompt),offlineReady,updateReady,fullscreen,install,toggleFullscreen};
}

export function PwaSettings({pwa}){
  return <section className="pwa-settings" aria-label="Приложение">
    <h3>Chess Forge на устройстве</h3>
    <p role="status">{pwa.offlineReady?'Офлайн-игра и Stockfish готовы.':'Офлайн-ресурсы загружаются при подключении.'}</p>
    {pwa.updateReady&&<p role="status">Обновление готово и будет загружено при следующем открытии страницы.</p>}
    <div className="pwa-actions">
      {pwa.updateReady&&<button type="button" onClick={()=>location.reload()}>Обновить сейчас</button>}
      {pwa.canInstall&&!pwa.installed&&<button type="button" onClick={pwa.install}>Установить приложение</button>}
      {document.fullscreenEnabled&&<button type="button" onClick={pwa.toggleFullscreen}>{pwa.fullscreen?'Выйти из полноэкранного режима':'Полноэкранный режим'}</button>}
    </div>
    {pwa.installed?<p>Приложение установлено.</p>:!pwa.canInstall&&<p>Для установки откройте меню браузера и выберите «Установить приложение» или «На главный экран».</p>}
  </section>;
}
