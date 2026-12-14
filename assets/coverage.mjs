// Stable symbol-based rotation; turnover changes cannot skip a symbol in a cycle.
export function planBatch(eligible,previous,limit){
 const live=new Set(eligible.map(q=>q.symbol));
 const fresh=!previous||previous.pending.length===0;
 const state=fresh?{cycle:(previous?.cycle??0)+1,pending:[...live],done:[],failed:[],removed:[],total:live.size}:{cycle:previous.cycle,pending:previous.pending.filter(s=>live.has(s)),done:[...previous.done],failed:[...previous.failed],removed:[...previous.removed,...previous.pending.filter(s=>!live.has(s))],total:previous.total};
 const bySymbol=new Map(eligible.map(q=>[q.symbol,q]));
 const selected=state.pending.slice(0,limit).map(s=>bySymbol.get(s));
 return {state,selected};
}
export function finishBatch(state,results,failed){
 const successful=new Set(results.map(r=>r.symbol)),errors=new Set(failed);
 return {...state,pending:state.pending.filter(s=>!successful.has(s)&&!errors.has(s)),done:[...state.done,...successful],failed:[...state.failed,...errors]};
}
export function blockSummary(results){const counts=new Map();for(const r of results){for(const b of new Set(r.blocks??[]))counts.set(b,(counts.get(b)??0)+1)}return [...counts].sort((a,b)=>b[1]-a[1]);}
