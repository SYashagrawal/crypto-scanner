import {TF,STRATEGIES,evaluate,features,paperExit,observe,invalidated,MAX_TRIGGER_AGE} from './engine.mjs';
const live=s=>['LONG','SHORT'].includes(s), dir=s=>s==='LONG'?1:-1;
export function metrics(trades){let net=0,peak=0,dd=0,win=0,loss=0,wins=0;for(const t of trades){net+=t.pnl;peak=Math.max(peak,net);dd=Math.max(dd,peak-net);if(t.pnl>0){wins++;win+=t.pnl}else if(t.pnl<0)loss-=t.pnl;}return {net,dd,winRate:trades.length?wins/trades.length*100:null,pf:loss?win/loss:win?Infinity:null,expectancy:trades.length?net/trades.length:null};}
export function historicalEntry(s,next,cfg,equity,spread){const d=dir(s.side),entry=next.o*(1+d*spread/200),cost=entry*(2*(cfg.fee+cfg.slip)+cfg.fundingReserve)/100,risk=(entry-s.stop)*d+cost;
 if(!(equity>0&&risk>cost&&(s.target-entry)*d>0)||Math.abs(entry-s.entry)>Math.abs(s.entry-s.stop)*.15||((s.target-entry)*d-cost)/risk<cfg.minRR||(entry-s.stop)*d/entry*100>cfg.maxStop)return null;
 const qty=Math.min(equity/entry,equity*cfg.risk/100/risk);if(!(qty>0))return null;return {...s,entry,qty,opened:next.t,deadline:next.t+(s.holdSeconds??21600),mae:0,mfe:0,fee:cfg.fee,slip:cfg.slip,fundingReserve:cfg.fundingReserve,status:'OPEN'};}
export function historicalExit(p,bar,spread,gap=false){const d=dir(p.side),factor=1-d*spread/200,o=bar.o*factor,low=bar.l*factor,high=bar.h*factor,close=bar.c*factor,now=bar.t+60;
 if(gap)return paperExit(p,d===1?Math.min(o,p.stop):Math.max(o,p.stop),'DATA GAP / CONSERVATIVE',now);
 const stop=d===1?low<=p.stop:high>=p.stop,target=d===1?high>=p.target:low<=p.target;
 if(p.pendingInvalidation){if(stop&&(o-p.stop)*d<=0)return paperExit(p,o,'STOP',now-60);if((o-p.target)*d>=0)return paperExit(p,p.target,'TARGET',now-60);return paperExit(p,o,'INVALIDATION',now-60);}
 if(stop)return paperExit(p,d===1?Math.min(o,p.stop):Math.max(o,p.stop),'STOP',now);
 if(target)return paperExit(p,p.target,'TARGET',now);
 if(now>=p.deadline)return paperExit(p,close,'TIME',now);return null;}
// Paired exit comparison: same already executed entry/quantity, no new entries.
// Only invalidation exits are counterfactual; unresolved paths are excluded from paired totals.
export function compareInvalidation(trades,minute,spread,end){
 const index=new Map(minute.map((b,i)=>[b.t,i]));let pairs=[],unresolved=0;
 for(const original of trades.filter(t=>t.reason==='INVALIDATION')){
  let i=index.get(original.closed),alt=null;
  if(i===undefined){unresolved++;continue;}
  const position={...original,pendingInvalidation:false,status:'OPEN'};
  for(;i<minute.length&&minute[i].t<end;i++){
   const bar=minute[i];const gap=i>0&&minute[i-1].t+60!==bar.t;
   alt=historicalExit(position,bar,spread,gap);if(alt)break;
  }
  if(!alt){unresolved++;continue;}
  pairs.push({symbol:original.symbol,side:original.side,strategy:original.strategy,opened:original.opened,originalClosed:original.closed,originalPnl:original.pnl,alternativeClosed:alt.closed,alternativePnl:alt.pnl,alternativeReason:alt.reason,delta:alt.pnl-original.pnl});
 }
 const originalNet=pairs.reduce((a,t)=>a+t.originalPnl,0),alternativeNet=pairs.reduce((a,t)=>a+t.alternativePnl,0);
 return {invalidations:trades.filter(t=>t.reason==='INVALIDATION').length,matched:pairs.length,unresolved,originalNet,alternativeNet,delta:alternativeNet-originalNet,improved:pairs.filter(t=>t.delta>1e-8).length,worse:pairs.filter(t=>t.delta< -1e-8).length,pairs};
}
export function replaySeries(symbol,series,cfg,{start,end,btcSeries=[],onProgress=()=>{}}){const minute=series['1m'],spread=cfg.replaySpread??Math.min(cfg.maxSpread/2,.05),names=['Combined',...STRATEGIES],tracks=Object.fromEntries(names.map(name=>[name,{trades:[],p:null,equity:cfg.capital,day:null,dayNet:0,dayStart:cfg.capital,blocked:0,used:new Set()}]));
 let cursors=Object.fromEntries(Object.keys(TF).map(tf=>[tf,0])),bc=0,blocks={},count=0;const splitAt=start+(end-start)*.7;
 for(let i=1;i<minute.length;i++){const bar=minute[i],now=bar.t+60;if(bar.t<start)continue;if(bar.t>=end)break;const next=minute[i+1],day=Math.floor(bar.t/86400),closed=new Set();
  for(const name of names){const t=tracks[name];if(t.day!==day){t.day=day;t.dayNet=0;t.dayStart=t.equity}if(t.p){const x=historicalExit(t.p,bar,spread,minute[i-1].t+60!==bar.t&&t.p.opened<bar.t);if(x){t.trades.push(x);t.equity+=x.pnl;t.dayNet+=x.pnl;t.p=null;closed.add(name)}else{let d=dir(t.p.side),factor=1-d*spread/200;t.p=observe(observe(t.p,bar.l*factor),bar.h*factor);if(invalidated(t.p,minute.slice(i-1,i+1)))t.p.pendingInvalidation=true;}}}
  if(now%300>=MAX_TRIGGER_AGE||!next||next.t!==now||next.t>=end)continue;
  const subset=Object.fromEntries(Object.keys(TF).map(tf=>{let a=series[tf],j=cursors[tf];while(j<a.length&&a[j].t+TF[tf]<=now)j++;cursors[tf]=j;return [tf,a.slice(Math.max(0,j-100),j)]}));
  while(bc<btcSeries.length&&btcSeries[bc].t+900<=now)bc++;const ba=btcSeries.slice(Math.max(0,bc-100),bc);let btc=ba.length>=55&&now-(ba.at(-1).t+900)<=900&&ba.slice(-30).every((x,j,a)=>!j||x.t-a[j-1].t===900)?({1:'BULLISH','-1':'BEARISH',0:'RANGE'})[features(ba).trend]:'Unavailable';
  const price=bar.c,q={price,bid:price*(1-spread/200),ask:price*(1+spread/200),spread,ts:now,turnover:cfg.minTurnover};
  const s=evaluate(symbol,subset,q,{...cfg,pause:false,strategies:STRATEGIES},now,{btc});count++;for(const b of s.blocks)blocks[b]=(blocks[b]??0)+1;
  for(const name of names){const t=tracks[name];if(t.p||closed.has(name))continue;if(t.dayNet<=-t.dayStart*cfg.dailyLoss/100){t.blocked++;continue}
   let candidate;if(name==='Combined'){const opts=(s.alternatives??[]).filter(x=>!x.blocks.length&&(cfg.strategies??STRATEGIES).includes(x.strategy));if(opts.length&&!opts.some(x=>x.side!==opts[0].side&&Math.abs(x.score-opts[0].score)<=5))candidate=opts[0];}else{const opts=(s.alternatives??[]).filter(x=>x.strategy===name&&!x.blocks.length);if(opts.length&&!opts.some(x=>x.side!==opts[0].side&&Math.abs(x.score-opts[0].score)<=5))candidate=opts[0];}
   if(candidate){const key=candidate.side+':'+candidate.triggerAt;if(t.used.has(key))continue;const {reasons,blocks,...clean}=candidate;t.p=historicalEntry({...clean,symbol},next,cfg,t.equity,spread);if(t.p)t.used.add(key);}
  }
  if(count%1000===0)onProgress('Replay '+Math.min(100,Math.round((now-start)/(end-start)*100))+'%');
 }
 const summaries=names.map(name=>{let t=tracks[name],split=t.trades.filter(x=>x.opened>=splitAt),first=t.trades.filter(x=>x.opened<splitAt);return {name,trades:t.trades.length,...metrics(t.trades),firstTrades:first.length,firstNet:metrics(first).net,lastTrades:split.length,lastNet:metrics(split).net,lastPF:metrics(split).pf,openExcluded:!!t.p,dayBlocks:t.blocked};});
 const t=tracks.Combined;const folds=Array.from({length:3},(_,i)=>{const from=start+(end-start)*i/3,to=start+(end-start)*(i+1)/3;let trades=t.trades.filter(x=>x.opened>=from&&x.closed<=to);return {from,to,trades:trades.length,...metrics(trades)};});return {invalidationComparison:compareInvalidation(t.trades,minute,spread,end),folds,independentTrades:Object.fromEntries(names.map(n=>[n,tracks[n].trades])),trades:t.trades,...metrics(t.trades),from:Math.max(start,minute.find(x=>x.t>=start)?.t??start),to:minute.at(-1)?.t,openExcluded:!!t.p,split:t.trades.filter(x=>x.opened>=splitAt),coverage:minute.filter(x=>x.t>=start&&x.t<end).length/((end-start)/60),strategies:summaries,blocks:Object.entries(blocks).sort((a,b)=>b[1]-a[1]),evaluations:count,btcCoverage:symbol==='BTCUSD'?'Not required':btcSeries.length?'Available (gaps checked)':'Unavailable',spread};}
