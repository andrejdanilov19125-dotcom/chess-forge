import {Chess} from 'chess.js';

const opposite = color => color === 'w' ? 'b' : 'w';
const tokenPattern = /^[a-f0-9]{64}$/;
const controls = new Set(['60:0','180:2','300:0','600:0','900:10','0:0']);
const fail = (message, status = 400) => Object.assign(new Error(message), {status});
function gameFor(state) {
  const game = new Chess();
  for (const move of state.moves) game.move(move);
  return game;
}
function begin(state, now) {
  state.moves = [];
  state.clocks = {w: state.seconds * 1000, b: state.seconds * 1000};
  state.started = now;
  state.status = 'playing';
  state.result = null;
  state.draw = null;
  state.rematch = null;
  state.round++;
}
function finish(state, winner, reason) {
  state.status = 'finished';
  state.result = {winner, reason};
  state.draw = null;
}
function remaining(state, turn, now) {
  const clocks = {...state.clocks};
  if (state.status === 'playing' && state.seconds) clocks[turn] = Math.max(0, clocks[turn] - Math.max(0, now - state.started));
  return clocks;
}
export function executeRoom(previous, command, now = Date.now()) {
  if (!command || !tokenPattern.test(command.token || '')) throw fail('Недействительный ключ игрока', 401);
  const {token, action} = command;
  let state = previous ? structuredClone(previous) : null;
  if (action === 'create' && !state) {
    const {seconds, increment} = command;
    if (!controls.has(`${seconds}:${increment}`) || !Number.isInteger(seconds) || !Number.isInteger(increment)) throw fail('Некорректный контроль времени');
    const color = command.color === 'b' ? 'b' : 'w';
    state = {players:{[color]:token}, seconds, increment, moves:[], clocks:{w:seconds*1000,b:seconds*1000}, started:now, status:'waiting', result:null, draw:null, rematch:null, round:0};
  }
  if (!state) throw fail('Комната не найдена',404);
  let color = Object.keys(state.players).find(c => state.players[c] === token);
  if (action === 'join' && !color) {
    if (state.status !== 'waiting') throw fail('Комната уже занята',409);
    color = state.players.w ? 'b' : 'w';
    state.players[color] = token;
    begin(state, now);
  }
  if (!color) throw fail('Доступ запрещён',403);
  const game = gameFor(state);
  const currentClocks = remaining(state, game.turn(), now);
  if (state.status === 'playing' && state.seconds && currentClocks[game.turn()] === 0) {
    state.clocks = currentClocks;
    // If the opponent has no mating material even with help, a flag fall is drawn.
    const otherPieces = game.board().flat().filter(p => p && p.color !== game.turn() && p.type !== 'k');
    finish(state, otherPieces.length ? opposite(game.turn()) : null, 'timeout');
  }
  if (action === 'move') {
    if (state.status !== 'playing') throw fail('Партия завершена или не началась',409);
    if (command.round !== state.round || command.ply !== state.moves.length) throw fail('Позиция изменилась',409);
    if (game.turn() !== color) throw fail('Сейчас очередь противника',409);
    const {from,to,promotion} = command;
    if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to) || (promotion && !/^[qrbn]$/.test(promotion))) throw fail('Некорректный ход');
    let move;
    try { move = game.move({from,to,promotion}); } catch { throw fail('Нелегальный ход'); }
    state.moves.push({from,to,...(move.promotion ? {promotion:move.promotion} : {})});
    state.clocks = currentClocks;
    if (state.seconds) state.clocks[color] += state.increment * 1000;
    state.started = now;
    if (state.draw && state.draw !== color) state.draw = null;
    if (game.isCheckmate()) finish(state,color,'mate');
    else if (game.isDraw()) finish(state,null,game.isStalemate()?'stalemate':'draw');
  } else if (['resign','draw','decline'].includes(action)) {
    if (state.status !== 'playing') throw fail('Партия не идёт',409);
    if (command.round !== state.round) throw fail('Партия изменилась',409);
    if (action === 'resign' || (action === 'draw' && state.draw && state.draw !== color)) {
      state.clocks = currentClocks;
      finish(state,action === 'resign' ? opposite(color):null, action === 'resign'?'resign':'agreement');
    } else if (action === 'draw') state.draw = color;
    else if (state.draw !== color) state.draw = null;
  } else if (action === 'rematch') {
    if (state.status !== 'finished' || command.round !== state.round) throw fail('Реванш пока недоступен',409);
    if (state.rematch && state.rematch !== color) {
      state.players = {w:state.players.b,b:state.players.w};
      color = opposite(color);
      begin(state,now);
    } else state.rematch = color;
  } else if (!['create','join','state'].includes(action)) throw fail('Неизвестная команда');
  const position = gameFor(state);
  const {players, started, ...publicState} = state;
  return {state, view:{...publicState, color, fen:position.fen(), turn:position.turn(), pgn:position.pgn(), clocks:remaining(state,position.turn(),now), serverTime:now}};
}
