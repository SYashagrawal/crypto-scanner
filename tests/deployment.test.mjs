import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import * as engine from '../assets/v4.3/engine.mjs';
import * as data from '../assets/v4.3/data.mjs';
import * as stream from '../assets/v4.3/stream.mjs';
const root=new URL('../',import.meta.url);
test('versioned HTML and complete browser module graph',async()=>{
 const html=await readFile(new URL('index.html',root),'utf8');
 assert.ok(html.includes('V4.3 standalone ready'));assert.ok(!html.includes('<script type="module" src='));assert.ok(html.includes('id="coverageInfo"'));assert.ok(html.includes('id="blockInfo"'));const embedded=html.match(/<script type="module">\n([\s\S]*?)<\/script>/)[1];assert.equal(embedded,await readFile(new URL('tests/standalone.mjs',root),'utf8'));
 const files=['app','boot','engine','data','stream','replay'];
 for(const name of files){const src=await readFile(new URL(`assets/v4.3/${name}.mjs`,root),'utf8');for(const match of src.matchAll(/(?:from\s*|import\s*\()\s*['"](\.\/[^'"]+)['"]/g)){await access(new URL(match[1],new URL('assets/v4.3/',root)));}}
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
  await import('./standalone.mjs');
  assert.equal(doc.documentElement.dataset.scannerReady,'4.3');
  assert.equal(ids.get('scan').disabled,false);
  assert.equal(typeof ids.get('scan').onclick,'function');
  assert.equal(typeof ids.get('runTest').onclick,'function');
  assert.equal((ids.get('strategyFields').innerHTML.match(/name="strategy"/g)||[]).length,7);
 }finally{keys.forEach((k,i)=>saved[i]?Object.defineProperty(globalThis,k,saved[i]):delete globalThis[k]);}
});
