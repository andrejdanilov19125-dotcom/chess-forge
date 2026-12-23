import {executeRoom} from './room.js';

const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Content-Type':'application/json'};
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers});
export default {
  async fetch(request,env) {
    if (request.method === 'OPTIONS') return new Response(null,{status:204,headers});
    const room = new URL(request.url).pathname.match(/^\/rooms\/([a-f0-9]{32})$/)?.[1];
    if (!room || request.method !== 'POST') return json({error:'Неизвестная команда'},404);
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request);
  }
};
export class GameRoom {
  constructor(ctx) {this.ctx=ctx;this.queue=Promise.resolve();}
  async fetch(request) {
    let cmd;
    try {
      const body = await request.text();
      if (body.length > 2000) return json({error:'Слишком большой запрос'},413);
      cmd=JSON.parse(body);
    } catch {return json({error:'Некорректный запрос'},400);}
    const task = this.queue.then(async () => {
      try {
        const previous = await this.ctx.storage.get('room');
        const {state,view} = executeRoom(previous,cmd);
        if (JSON.stringify(previous) !== JSON.stringify(state)) await this.ctx.storage.put('room',state);
        return json(view);
      } catch(error) {return json({error:error.status ? error.message : 'Ошибка сервера'},error.status || 500);}
    });
    this.queue = task.catch(()=>undefined);
    return task;
  }
}
