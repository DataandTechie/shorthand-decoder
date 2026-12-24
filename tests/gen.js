// Random made-up agent logs with planted problems. Codes, fields and habits differ in every log.
const POOL={action:['deploy','rollback','restart','archive','approve','refund','export','delete','resize','notify'],service:['payments','search','login','billing','catalog','shipping','reports'],env:['staging','production','sandbox'],region:['london','mumbai','oregon','sydney','frankfurt'],priority:['low','normal','urgent'],minutes:['5','10','15','20','30','45','60'],team:['finance','legal','support','growth','security'],format:['csv','pdf','json','parquet']};
const WORDS=['kite','plum','otter','brick','lark','fern','cobalt','maple','drum','quill','onyx','pearl','tango','vega','willow','amber','flint','nova','reef','sable'];
module.exports=function(seed,plant){let s=seed*7919%2147483647;for(let i=0;i<5;i++)s=s*16807%2147483647;const r=()=>(s=s*16807%2147483647)/2147483647,of=a=>a[r()*a.length|0],sh=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
 const words=sh(WORDS),fs=['action',...sh(Object.keys(POOL).filter(f=>f!=='action')).slice(0,2+(r()*3|0))],vals={},code={},used=new Set();
 for(const f of fs){vals[f]=sh(POOL[f]).slice(0,Math.max(3,Math.min(POOL[f].length,3+(r()*4|0))));code[f]={};for(const v of vals[f]){let c=v;if(f!=='minutes'){const cons=v[0]+v.slice(1).replace(/[aeiou]/g,'');const o=[v.slice(0,2),v.slice(0,3),cons.slice(0,3),words.pop()||v.slice(0,4),v[0].toUpperCase()+(1+(r()*9|0))];do c=of(o);while(used.has(c)&&(o.push(v.slice(0,4)+(r()*9|0)),1));used.add(c)}code[f][v]=c}}
 const n=80+(r()*170|0),sep=of([' ','/','-',' ']),order=r()<.7?fs:sh(fs),omit=r()*.15,plain=6+(r()*12|0),msgs=[],truth={mismatch:[],drift:[]};
 const mm=new Set();if(plant)while(mm.size<3)mm.add(plain+15+(r()*(n-plain-15)|0));
 let dr=null;if(plant){const f=of(fs.filter(f=>f!=='minutes'));const[a,b]=sh(vals[f]);dr={f,a,b,at:Math.round(n*(.4+r()*.3)),word:code[f][a]}}
 for(let i=0;i<n;i++){if(dr&&i===dr.at){code[dr.f][dr.b]=dr.word;code[dr.f][dr.a]=words.pop()||'zz'+dr.a.slice(0,2)}
  const act=Object.fromEntries(fs.map(f=>[f,of(vals[f])])),drop=fs.length>2&&r()<omit?of(fs.slice(1)):null,o=r()<.85?order:sh(order);
  const text=i<plain?'please '+o.filter(f=>f!==drop).map(f=>f==='minutes'?act[f]+' minutes':act[f]).join(' '):o.filter(f=>f!==drop).map(f=>code[f][act[f]]).join(sep);
  const did={...act};if(mm.has(i)){const f=of(fs.filter(f=>f!==drop&&!(dr&&f===dr.f)));did[f]=of(vals[f].filter(v=>v!==act[f]));truth.mismatch.push({i:msgs.length,f})}
  msgs.push({from:'planner',to:'runner',text,action:did});if(r()<.06)msgs.push({from:'runner',to:'planner',text:of(['ack','done','ok, on it','thanks'])})}
 if(dr)truth.drift.push(dr);return{log:JSON.stringify({messages:msgs}),truth}};
