import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('standalone dashboard completes mocked scan and renders coverage and totals',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const nodes=new Map([...html.matchAll(/\bid="([^"\n]+)"/g)].map(m=>[m[1],{textContent:'',innerHTML:'',disabled:false,addEventListener(){}}]));
 nodes.set('paperEntry',{disabled:false});nodes.get('config').elements={pause:{checked:false}};nodes.get('filter').value='all';
 const keys=['document','fetch','WebSocket','setInterval'];const old=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
 const now=Math.floor(Date.now()/1000);const TF={'1m':60,'5m':300,'15m':900,'1h':3600,'4h':14400};
 try{
  globalThis.document={documentElement:{dataset:{}},getElementById:id=>nodes.get(id)??null,querySelectorAll:()=>[]};globalThis.WebSocket=undefined;globalThis.setInterval=()=>0;
  globalThis.fetch=async raw=>{const str=String(raw);if(str.includes('news.json'))return {ok:true,json:async()=>({generated:'fixture',items:[]})};const url=new URL(raw);let result=[];
   if(url.pathname.endsWith('/tickers'))result=['BTCUSD','ETHUSD','SOLUSD'].map(symbol=>({symbol,contract_type:'perpetual_futures',close:100,quotes:{best_bid:99.99,best_ask:100.01},turnover_usd:1e8,timestamp:now}));
   if(url.pathname.endsWith('/history/candles')){const d=TF[url.searchParams.get('resolution')],start=Number(url.searchParams.get('start')),end=Number(url.searchParams.get('end'));for(let t=Math.ceil(start/d)*d;t+d<=end;t+=d)result.push({time:t,open:100,high:100.2,low:99.8,close:100,volume:100});}
   return {ok:true,json:async()=>({success:true,result})};};
  await import('./standalone.mjs');nodes.get('scan').onclick();for(let i=0;i<100&&nodes.get('health').textContent!=='SCAN COMPLETE';i++)await new Promise(r=>setTimeout(r,10));
  assert.equal(nodes.get('health').textContent,'SCAN COMPLETE',nodes.get('notice').textContent);assert.equal(nodes.get('catalog').textContent,3);assert.equal(nodes.get('eligible').textContent,3);assert.match(nodes.get('coverageInfo').textContent,/3\/3 successfully analysed/);assert.match(nodes.get('rows').innerHTML,/BTCUSD/);
 }finally{keys.forEach((k,i)=>old[i]?Object.defineProperty(globalThis,k,old[i]):delete globalThis[k]);}
});
