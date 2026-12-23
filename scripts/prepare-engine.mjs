import {mkdir,copyFile} from 'node:fs/promises';
const dir = new URL('../public/engine/', import.meta.url);
await mkdir(dir,{recursive:true});
for (const name of ['stockfish-19-lite-single.js','stockfish-19-lite-single.wasm']) {
  await copyFile(new URL('../node_modules/stockfish/bin/'+name, import.meta.url), new URL(name,dir));
}
