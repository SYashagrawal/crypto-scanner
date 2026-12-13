export const TF={ '1m':60,'5m':300,'15m':900,'1h':3600,'4h':14400 };
export const STRATEGIES=['Trend pullback','Breakout','Breakout retest','Compression breakout','Momentum expansion','Liquidity sweep','Range rejection'];
export const defaults={limit:24,interval:60,minTurnover:100000,maxSpread:0.20,score:75,risk:0.5,capital:10000,fee:0.06,slip:0.03,fundingReserve:0.03,minRR:1.5,maxStop:2,maxPositions:2,dailyLoss:2,pause:false,strategies:[...STRATEGIES]};
export const num=x=>x===null||x===undefined||x===''?NaN:Number(x);
export const seconds=x=>{let n=num(x);while(n>1e11)n/=1000;return Math.floor(n)};
export const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
export const ema=(a,n)=>a.reduce((s,v,i)=>i?s+(v-s)*2/(n+1):v,0);
export function normalize(raw,tf,now=Date.now()/1000){const d=TF[tf];return [...new Map((Array.isArray(raw)?raw:[]).map(x=>{let c={t:seconds(x.time??x.t),o:num(x.open??x.o),h:num(x.high??x.h),l:num(x.low??x.l),c:num(x.close??x.c),v:num(x.volume??x.v)};return [c.t,c]})).values()].filter(x=>[x.t,x.o,x.h,x.l,x.c,x.v].every(Number.isFinite)&&x.t>0&&x.t%d===0&&x.t+d<=now&&x.l>0&&x.h>=Math.max(x.o,x.c,x.l)&&x.l<=Math.min(x.o,x.c)&&x.v>=0).sort((a,b)=>a.t-b.t)}
export function quote(t,received=Date.now()/1000){const bid=num(t?.quotes?.best_bid??t?.bid),ask=num(t?.quotes?.best_ask??t?.ask);const mid=(bid+ask)/2;return {symbol:String(t?.symbol??''),price:num(t?.close??t?.price),bid,ask,spread:bid>0&&ask>=bid?(ask-bid)/mid*100:NaN,turnover:num(t?.turnover_usd??(t?.turnover_symbol==='USD'?t.turnover:undefined)),oi:num(t?.oi_contracts??t?.oi),funding:num(t?.funding_rate),ts:seconds(t?.timestamp),received,change:num(t?.ltp_change_24h),mark:num(t?.mark_price),spot:num(t?.spot_price)}}
export function features(a){let c=a.map(x=>x.c),last=a.at(-1),prev=a.at(-2);let tr=a.slice(1).map((x,i)=>Math.max(x.h-x.l,Math.abs(x.h-a[i].c),Math.abs(x.l-a[i].c)));let atr=avg(tr.slice(-14)),g=0,l=0;for(let i=c.length-14;i<c.length;i++){let d=c[i]-c[i-1];g+=Math.max(0,d);l+=Math.max(0,-d)}let rsi=g+l===0?50:100*g/(g+l);let e20=ema(c,20),e50=ema(c,50),slope=(e20-ema(c.slice(0,-4),20))/atr;let prior=a.slice(-21,-1);let hi=Math.max(...prior.map(x=>x.h)),lo=Math.min(...prior.map(x=>x.l));let vol=avg(prior.map(x=>x.v));let vwapRows=a.slice(-24),vs=vwapRows.reduce((s,x)=>s+x.v,0);let vwap=vs?vwapRows.reduce((s,x)=>s+(x.h+x.l+x.c)/3*x.v,0)/vs:NaN;return {last,prev,atr,rsi,e20,e50,slope,hi,lo,rvol:vol>0?last.v/vol:NaN,vwap,trend:e20>e50&&slope>0.12?1:e20<e50&&slope<-.12?-1:0};}
export function evaluate(symbol,series,q,cfg=defaults,now=Date.now()/1000,context={}){const out={symbol,status:'NO TRADE',side:'—',score:0,reasons:[],blocks:[],at:now,price:q?.price??null,spread:q?.spread??null,turnover:q?.turnover??null,oi:q?.oi??null,funding:q?.funding??null,oiChange:context.oiChange??null,chart:series['5m']?.slice(-65)??[]};let f={};for(const [tf,d] of Object.entries(TF)){let a=series[tf]??[];if(a.length<55||!a.at(-1)||a.at(-1).t+d>now||now-(a.at(-1).t+d)>d*1.1||a.slice(-30).some((x,i,arr)=>i&&x.t-arr[i-1].t!==d)){out.blocks.push('Missing, stale or gapped '+tf+' candles');continue}f[tf]=features(a)}if(out.blocks.length)return out;
 const h=f['1h'],big=f['4h'],m=f['15m'],s=f['5m'],one=f['1m'];let price=q?.price;out.regime=h.trend===1?'BULLISH':h.trend===-1?'BEARISH':'RANGE';out.rsi=s.rsi;out.rvol=s.rvol;out.atrPct=s.atr/s.last.c*100;out.btc=context.btc??'Unavailable';out.book=context.book??null;out.flow=context.flow??null;out.cvd=context.cvd??null;out.flowTrades=context.flowTrades??0;out.basis=Number.isFinite(q?.mark)&&q?.spot>0?100*(q.mark/q.spot-1):null;
 if(!q||!Number.isFinite(price)||price<=0||!Number.isFinite(q.spread)||q.spread>cfg.maxSpread||q.spread<0)out.blocks.push('Missing or excessive executable spread');if(!q||!Number.isFinite(q.ts)||now-q.ts>90||q.ts-now>30)out.blocks.push('Ticker timestamp stale or missing');if(!Number.isFinite(q?.turnover)||q.turnover<cfg.minTurnover)out.blocks.push('USD turnover below filter / unavailable');if(cfg.pause)out.blocks.push('Manual event-risk pause');if(!Number.isFinite(s.atr)||s.atr<=0||out.atrPct>1.4||out.atrPct<0.025)out.blocks.push('Abnormal 5m volatility');if(!Number.isFinite(s.rvol)||!Number.isFinite(m.vwap))out.blocks.push('Volume data insufficient');
 const baseBlocks=[...out.blocks], allowed=Array.isArray(cfg.strategies)?cfg.strategies:STRATEGIES;
 const candidates=[];
 for(const d of [1,-1]){
   const side=d===1?'LONG':'SHORT',trend=h.trend===d&&m.trend===d,align=big.trend!==-d;
   const body=(s.last.c-s.last.o)*d,closeLocation=(s.last.c-s.last.l)/(s.last.h-s.last.l||1);
   const directionalClose=d===1?closeLocation>=.60:closeLocation<=.40;
   const breakout=(s.last.c-(d===1?s.hi:s.lo))*d>0;
   const pullback=(d===1?s.prev.l<=s.e20+s.atr*.35:s.prev.h>=s.e20-s.atr*.35)&&(s.last.c-s.e20)*d>0&&(s.last.c-s.prev.c)*d>0;
   const prior=series['5m'].slice(-22,-2),level=d===1?Math.max(...prior.map(x=>x.h)):Math.min(...prior.map(x=>x.l));
   const retest=(s.prev.c-level)*d>0&&(d===1?s.last.l<=level+s.atr*.25:s.last.h>=level-s.atr*.25)&&(s.last.c-level)*d>0;
   const range=h.trend===0&&m.trend===0&&(d===1?s.last.l<=s.lo+s.atr*.25&&s.last.c>s.lo&&s.rsi<48:s.last.h>=s.hi-s.atr*.25&&s.last.c<s.hi&&s.rsi>52);
   const sweep=(d===1?s.last.l<s.lo&&s.last.c>s.lo:s.last.h>s.hi&&s.last.c<s.hi)&&h.trend!==-d&&m.trend!==-d;
   const compression=Math.max(...prior.slice(-5).map(x=>x.h))-Math.min(...prior.slice(-5).map(x=>x.l))<s.atr*2.5;
   const triggers=[['Trend pullback',trend&&pullback],['Breakout',trend&&breakout],['Breakout retest',trend&&retest],['Compression breakout',trend&&compression&&breakout],['Momentum expansion',trend&&body>s.atr*.9&&s.rvol>=1.6],['Liquidity sweep',sweep],['Range rejection',range]];
   const active=triggers.filter(([name,pass])=>pass&&allowed.includes(name)).map(([name])=>name);
   for(const setup of active.length?active:['Developing']){
     const meanRevert=setup==='Range rejection'||setup==='Liquidity sweep';
     const tests=[['1h direction or reversal regime',h.trend===d||meanRevert,15],['4h not opposing',align,10],['15m structure aligned',m.trend===d||meanRevert,15],['5m strategy trigger',setup!=='Developing',20],['5m relative volume ≥ 1.2',s.rvol>=1.2,10],['1m directional confirmation',(one.last.c-one.prev.c)*d>0&&(one.last.c-one.e20)*d>0,10],['15m rolling VWAP alignment',meanRevert||(m.last.c-m.vwap)*d>0,10],['Momentum not exhausted',meanRevert||(d===1?s.rsi>=48&&s.rsi<=73:s.rsi<=52&&s.rsi>=27),10]];
     const score=tests.reduce((n,t)=>n+(t[1]?t[2]:0),0),blocks=[...baseBlocks];
     if(Number.isFinite(out.book)&&Number.isFinite(out.flow)&&out.book*d<-.35&&out.flow*d<-.3)blocks.push('Live order flow strongly opposes direction');
     if(Number.isFinite(out.basis)&&Math.abs(out.basis)>1)blocks.push('Abnormal mark/index basis');
     if(setup==='Developing')blocks.push('No enabled closed-candle strategy trigger');
     if(!align)blocks.push('4h direction opposes setup');
     if(!tests[5][1])blocks.push('1m confirmation missing');
     if(!tests[7][1])blocks.push('Momentum filter failed');
     if(score<cfg.score)blocks.push('Score below threshold');
     if(!directionalClose||body<=0)blocks.push('Weak trigger candle close');
     if((setup==='Breakout'||setup==='Compression breakout'||setup==='Momentum expansion')&&s.rvol<1.5)blocks.push('Expansion lacks relative volume');
     if(context.btc&&(context.btc==='BULLISH'&&d===-1||context.btc==='BEARISH'&&d===1)&&symbol!=='BTCUSD')blocks.push('BTC 15m trend opposes direction');
     let entry=d===1?q?.ask:q?.bid,levels={};
     if(Number.isFinite(entry)&&entry>0&&s.atr>0){
       const extreme=d===1?Math.min(...series['5m'].slice(-4).map(x=>x.l)):Math.max(...series['5m'].slice(-4).map(x=>x.h));
       const dist=Math.max(s.atr*.9,(entry-extreme)*d+s.atr*.15),cost=entry*(2*(cfg.fee+cfg.slip)+cfg.fundingReserve)/100,risk=dist+cost;
       const targetDistWanted=risk*(cfg.minRR+.25)+cost;
       // Never extend a target through the nearest known opposing level merely to pass R:R.
       const opposing=[d===1?m.hi:m.lo,d===1?h.hi:h.lo,d===1?big.hi:big.lo].map(x=>(x-entry)*d).filter(x=>x>0);
       if(meanRevert){const mid=(s.hi+s.lo)/2; if((mid-entry)*d>0)opposing.push((mid-entry)*d);else blocks.push('Range midpoint already crossed');}
       const targetDist=Math.min(targetDistWanted,...opposing),stop=entry-d*dist,target=entry+d*targetDist,rr=(targetDist-cost)/risk;
       levels={entry,stop,target,rr,stopPct:dist/entry*100,qty:Math.min(cfg.capital/entry,(cfg.capital*cfg.risk/100)/risk),notional:Math.min(cfg.capital,(cfg.capital*cfg.risk/100)/risk*entry),expires:Math.min(now+60,one.last.t+60+120),costPct:cost/entry*100};
       if(Math.abs(entry-s.last.c)>s.atr*.6)blocks.push('Entry moved too far from trigger');
       if(levels.stopPct>cfg.maxStop||stop<=0||target<=0)blocks.push('Stop or target outside risk limit');
       if(rr+1e-9<cfg.minRR)blocks.push('Net reward/risk below minimum');
       if(cost>=dist*.35)blocks.push('Trading friction too large relative to stop');
     }else blocks.push('No executable entry');
     candidates.push({side,score,strategy:setup,reasons:tests.map(([label,pass,weight])=>({label,pass,weight})),blocks,...levels});
   }
 }
 candidates.sort((a,b)=>Number(!b.blocks.length)-Number(!a.blocks.length)||b.score-a.score||(b.rr??0)-(a.rr??0)||a.blocks.length-b.blocks.length);
 const chosen=candidates[0];Object.assign(out,chosen);out.alternatives=candidates;
 // Opposing equally qualified setups are ambiguous rather than a forced directional call.
 if(!out.blocks.length&&candidates.some(c=>c.side!==out.side&&!c.blocks.length&&Math.abs(c.score-out.score)<=5))out.blocks=[...out.blocks,'Conflicting qualified directions'];
 out.status=out.blocks.length===0?out.side:out.score>=55?'WAIT':'NO TRADE';out.stage=out.status===out.side?'ENTRY CONFIRMED':out.strategy==='Developing'&&out.score>=55?'SETUP FORMING':out.status==='WAIT'?'AWAITING VALIDATION':'REJECTED';return out;
}

export function paperOpen(signal,cfg,now=Date.now()/1000){if(!['LONG','SHORT'].includes(signal.status)||!Number.isFinite(signal.expires)||signal.expires<now||!Number.isFinite(signal.qty)||signal.qty<=0)throw Error('Signal not actionable or expired');return {id:globalThis.crypto?.randomUUID?.()??String(Date.now())+Math.random(),symbol:signal.symbol,side:signal.side,entry:signal.entry,stop:signal.stop,target:signal.target,qty:signal.qty,opened:now,deadline:now+21600,fee:cfg.fee,slip:cfg.slip,fundingReserve:cfg.fundingReserve,status:'OPEN',strategy:signal.strategy,score:signal.score,last:signal.entry}}
export function paperExit(p,price,reason,now=Date.now()/1000){const d=p.side==='LONG'?1:-1;const exit=price*(1-d*p.slip/100);let entry=p.entry*(1+d*p.slip/100);return {...p,status:'CLOSED',exit,closed:now,reason,pnl:(exit-entry)*d*p.qty-(entry+exit)*p.qty*p.fee/100-entry*p.qty*p.fundingReserve/100}}
export function paperMark(p,q,now=Date.now()/1000){if(!q||!Number.isFinite(q.ts)||now-q.ts>90||q.ts-now>30)return p;let price=p.side==='LONG'?q.bid:q.ask;if(!Number.isFinite(price)||price<=0)return p;let d=p.side==='LONG'?1:-1; if((price-p.stop)*d<=0)return paperExit(p,price,'STOP',now);if((price-p.target)*d>=0)return paperExit(p,price,'TARGET',now);if(now>=p.deadline)return paperExit(p,price,'TIME',now);return {...p,last:price,lastAt:now}}
