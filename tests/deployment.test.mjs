import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import * as engine from '../assets/v4.2/engine.mjs';
import * as data from '../assets/v4.2/data.mjs';
import * as stream from '../assets/v4.2/stream.mjs';
const root=new URL('../',import.meta.url);
test('versioned HTML and complete browser module graph',async()=>{
 const html=await readFile(new URL('index.html',root),'utf8');
 for(const path of ['assets/v4.2/boot.mjs','assets/v4.2/style.css','assets/v4.2/favicon.svg']){assert.ok(html.includes(path));await access(new URL(path,root));}
 const files=['app','boot','engine','data','stream','replay'];
 for(const name of files){const src=await readFile(new URL(`assets/v4.2/${name}.mjs`,root),'utf8');for(const match of src.matchAll(/(?:from\s*|import\s*\()\s*['"](\.\/[^'"]+)['"]/g)){await access(new URL(match[1],new URL('assets/v4.2/',root)));}}
});
test('browser named imports are present',()=>{
 for(const k of ['defaults','STRATEGIES','paperOpen','paperExit','paperMark','invalidated'])assert.ok(k in engine,k);
 assert.equal(engine.STRATEGIES.length,7);
 for(const k of ['scan','tickers','backtest','candles'])assert.equal(typeof data[k],'function');
 assert.equal(typeof stream.MarketStream,'function');
});
test('actual browser entry module initializes against a minimal DOM and mocked network',async()=>{
 const html=await readFile(new URL('index.html',root),'utf8');
 const ids=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],{textContent:'',innerHTML:'',disabled:false,addEventListener(){}}]));
 ids.get('config').elements={pause:{checked:false}};
 const doc={documentElement:{dataset:{}},getElementById:id=>ids.get(id)??null,querySelectorAll:()=>[]};
 const keys=['document','fetch','WebSocket','setInterval'];const saved=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
 try{
  globalThis.document=doc;globalThis.WebSocket=undefined;globalThis.setInterval=()=>0;
  globalThis.fetch=async url=>({ok:true,json:async()=>String(url).includes('news.json')?{generated:'fixture',items:[]}:{success:true,result:[]}});
  await import('../assets/v4.2/boot.mjs');
  assert.equal(doc.documentElement.dataset.scannerReady,'4.2');
  assert.equal(ids.get('scan').disabled,false);
  assert.equal(typeof ids.get('scan').onclick,'function');
  assert.equal(typeof ids.get('runTest').onclick,'function');
  assert.equal((ids.get('strategyFields').innerHTML.match(/name="strategy"/g)||[]).length,7);
 }finally{keys.forEach((k,i)=>saved[i]?Object.defineProperty(globalThis,k,saved[i]):delete globalThis[k]);}
});
