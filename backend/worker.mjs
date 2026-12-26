const ORIGIN='https://olegmidas.github.io';
const MAX=1_450_000, PAGE=5;
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Max-Age':'600','Vary':'Origin','X-Content-Type-Options':'nosniff'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers});
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
async function allowed(request,env){
  const auth=request.headers.get('Authorization')||'';
  if(!/^Bearer [0-9a-f]{64}$/.test(auth)||!/^([0-9a-f]{64})$/.test(env.AUTH_HASH||''))return false;
  const digest=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth.slice(7))));let diff=0;for(let i=0;i<64;i++)diff|=digest.charCodeAt(i)^env.AUTH_HASH.charCodeAt(i);return diff===0;
}
const schemas=['CREATE TABLE IF NOT EXISTS sync_clock (id INTEGER PRIMARY KEY CHECK(id=1), seq INTEGER NOT NULL)','INSERT OR IGNORE INTO sync_clock VALUES(1,0)','CREATE TABLE IF NOT EXISTS sync_items (item_key TEXT PRIMARY KEY, seq INTEGER NOT NULL UNIQUE, op_id TEXT NOT NULL, iv TEXT NOT NULL, data TEXT NOT NULL)'];
function valid(b){return b&&typeof b==='object'&&typeof b.id==='string'&&/^[a-zA-Z0-9-]{12,90}$/.test(b.id)&&typeof b.key==='string'&&/^[0-9a-f]{64}$/.test(b.key)&&Number.isSafeInteger(b.expected)&&b.expected>=0&&typeof b.iv==='string'&&/^[A-Za-z0-9+/]{16}$/.test(b.iv)&&typeof b.data==='string'&&b.data.length>=24&&b.data.length<=MAX&&/^[A-Za-z0-9+/]+={0,2}$/.test(b.data)&&b.data.length%4===0}
export default {async fetch(request,env){
  const u=new URL(request.url),origin=request.headers.get('Origin');
  if(origin&&origin!==ORIGIN)return json({error:'Origin not allowed'},403);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(u.pathname==='/health'&&request.method==='GET')return json({service:'universe-sync',version:1,configured:!!env.DB&&/^[0-9a-f]{64}$/.test(env.AUTH_HASH||'')});
  if(!env.DB||!(await allowed(request,env)))return json({error:'Unauthorized'},401);
  try{
    await env.DB.batch(schemas.map(x=>env.DB.prepare(x)));
    if(u.pathname==='/v1/events'&&request.method==='GET'){
      const a=u.searchParams.get('after')||'0';if(!/^\d{1,15}$/.test(a)||!Number.isSafeInteger(Number(a)))return json({error:'Invalid cursor'},400);
      const {results}=await env.DB.prepare('SELECT seq, item_key AS key, op_id AS id, iv, data FROM sync_items WHERE seq > ? ORDER BY seq ASC LIMIT ?').bind(Number(a),PAGE).all();
      return json({events:results,more:results.length===PAGE});
    }
    if(u.pathname==='/v1/events'&&request.method==='POST'){
      if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON expected'},415);
      const length=request.headers.get('Content-Length');if(length&&Number(length)>MAX+1024)return json({error:'Too large'},413);
      const reader=request.body?.getReader();if(!reader)return json({error:'Body required'},400);
      let chunks=[],total=0;for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX+1024){await reader.cancel();return json({error:'Too large'},413)}chunks.push(value)}
      const bytes=new Uint8Array(total);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length}let b;try{b=JSON.parse(new TextDecoder().decode(bytes))}catch{return json({error:'Invalid JSON'},400)}if(!valid(b))return json({error:'Invalid event'},400);
      const statements=[env.DB.prepare('UPDATE sync_clock SET seq=seq+1 WHERE id=1'),env.DB.prepare('INSERT INTO sync_items(item_key,seq,op_id,iv,data) SELECT ?,seq,?,?,? FROM sync_clock WHERE id=1 AND (?=0 OR EXISTS(SELECT 1 FROM sync_items WHERE item_key=? AND seq=?)) ON CONFLICT(item_key) DO UPDATE SET seq=excluded.seq,op_id=excluded.op_id,iv=excluded.iv,data=excluded.data WHERE sync_items.seq=?').bind(b.key,b.id,b.iv,b.data,b.expected,b.key,b.expected,b.expected),env.DB.prepare('SELECT seq,item_key AS key,op_id AS id,iv,data FROM sync_items WHERE item_key=?').bind(b.key)];
      const results=await env.DB.batch(statements);const current=results[2].results[0];
      return current?.id===b.id?json({ok:true,item:current}):json({error:'Conflict',item:current||null},409);
    }
    return json({error:'Not found'},404);
  }catch{return json({error:'Storage temporarily unavailable'},503)}
}};
