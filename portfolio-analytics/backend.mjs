import { neon } from '@neondatabase/serverless';
import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';
import dashboard from './dashboard.html' with { type: 'text' };
const db = neon(process.env.ANALYTICS_DATABASE_URL || process.env.DATABASE_URL);
const OWNER = process.env.ADMIN_USER_ID;
const EMAIL = process.env.ADMIN_EMAIL;
const AUTH = process.env.NEON_AUTH_BASE_URL || 'https://ep-nameless-snow-bhcdpw53.neonauth.c-10.eu-central-1.aws.neon.tech/portfolio_analytics/auth';
const key = process.env.ADMIN_SESSION_SECRET;
const origins = new Set(['https://elenepitskhelauri.github.io','https://elenepitskhelauri.vercel.app','https://elenepitskhelauri-elenepitskhelauri.vercel.app']);
const sections = new Set(['Home','Selected work','About','Skills','Projects','Education','Achievements','STEM camp','Borjomi ceremony','All Healthy Slovenia','All Healthy Norway','Certificates','Experience','Languages','Contact']);
const allowedType = new Set(['section','project','certificate','cv','external']);
const devices = new Set(['desktop','tablet','mobile','unknown']);
const sources = new Set(['direct','search','github','linkedin','social','other']);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const baseHeaders = {'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY'};
function out(data,status=200,extra={}) {return Response.json(data,{status,headers:{...baseHeaders,...extra}});}
const hmac = s => createHmac('sha256', key).update(s).digest('base64url');
function session(req) { if (!key) return false; const c=req.headers.get('cookie')?.match(/(?:^|;\s*)portfolio_admin=([^;]+)/)?.[1]; if (!c) return false; const [exp,nonce,sig]=c.split('.'); if (!/^\d{10}$/.test(exp)||!nonce||!sig||Number(exp)<=Date.now()/1000) return false; const expected=hmac(exp+'.'+nonce); return sig.length===expected.length && timingSafeEqual(Buffer.from(sig),Buffer.from(expected)); }
const cookie=(value,maxAge)=>'portfolio_admin='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+maxAge;
function ownOrigin(req){const origin=req.headers.get('origin');return origin===new URL(req.url).origin;}
async function body(req){if(!req.headers.get('content-type')?.includes('application/json'))throw Error('invalid');const reader=req.body?.getReader();if(!reader)throw Error('invalid');let size=0; const parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();throw Error('size');}parts.push(Buffer.from(value));}return JSON.parse(Buffer.concat(parts).toString('utf8'));}
async function throttle(id,seconds,max){const rows=await db`INSERT INTO portfolio_admin_attempts (attempt_key,window_start,attempts) VALUES (${id},now(),1) ON CONFLICT(attempt_key) DO UPDATE SET window_start=CASE WHEN portfolio_admin_attempts.window_start < now()-make_interval(secs=>${seconds}) THEN now() ELSE portfolio_admin_attempts.window_start END, attempts=CASE WHEN portfolio_admin_attempts.window_start < now()-make_interval(secs=>${seconds}) THEN 1 ELSE portfolio_admin_attempts.attempts+1 END WHERE portfolio_admin_attempts.window_start < now()-make_interval(secs=>${seconds}) OR portfolio_admin_attempts.attempts < ${max} RETURNING attempts`;return rows.length>0;}
async function authRequest(path,payload){return fetch(AUTH+path,{method:'POST',headers:{'Content-Type':'application/json','Origin':new URL(AUTH).origin},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(10000)});}
async function ingest(req,h){
 if(req.method!=='POST') return out({error:'Method not allowed'},405,h);
 let x;try{x=await body(req)}catch{return out({error:'Invalid request'},400,h)}
 if(!x||!uuid.test(x.session||'')||!uuid.test(x.visitor||'')||!devices.has(x.device)||!sources.has(x.source)||!Array.isArray(x.events)||x.events.length>20) return out({error:'Invalid event'},400,h);
 const events=x.events.filter(e=>e&&uuid.test(e.id||'')&&allowedType.has(e.type)&&typeof e.target==='string'&&e.target.length>0&&e.target.length<=100&&/^[\p{L}\p{N} .,&()'’+\-–—:/!]+$/u.test(e.target)&&(e.type!=='section'||sections.has(e.target)));
 const seconds=Number.isInteger(x.seconds)&&x.seconds>=0&&x.seconds<=60?x.seconds:0;
 // Only one visit per session; a race-safe refresh never changes the anonymous visitor ID.
 const rows=await db`INSERT INTO portfolio_visits(session_id,visitor_id,device,source) SELECT ${x.session}::uuid,${x.visitor}::uuid,${x.device},${x.source} WHERE (SELECT count(*) FROM portfolio_visits WHERE started_at >= current_date) < 10000 OR EXISTS(SELECT 1 FROM portfolio_visits WHERE session_id=${x.session}::uuid) ON CONFLICT(session_id) DO UPDATE SET engagement_seconds=LEAST(21600,portfolio_visits.engagement_seconds+LEAST(${seconds},GREATEST(0,EXTRACT(epoch from (now()-portfolio_visits.last_seen_at))::int))),last_seen_at=now() WHERE portfolio_visits.visitor_id=excluded.visitor_id AND portfolio_visits.started_at>now()-interval '24 hours' RETURNING session_id`;
 if(!rows.length) return out({error:'Visit expired or capacity reached'},429,{...h,'retry-after':'60'});
 if(events.length) await db`INSERT INTO portfolio_events(event_id,session_id,event_type,target) SELECT e.id::uuid,${x.session}::uuid,e.type,e.target FROM jsonb_to_recordset(${JSON.stringify(events)}::jsonb) AS e(id text,type text,target text) WHERE (SELECT count(*) FROM portfolio_events WHERE session_id=${x.session}::uuid)<120 ON CONFLICT DO NOTHING`;
 return out({ok:true},200,h);
}
async function report(days){
 const d=Math.max(1,Math.min(90,days));
 const [summary,daily,top,latest,devices,source]=await Promise.all([
 db`SELECT count(*)::int AS visits,count(DISTINCT visitor_id)::int AS visitors,count(*) FILTER (WHERE started_at AT TIME ZONE 'Asia/Tbilisi' >= (now() AT TIME ZONE 'Asia/Tbilisi')::date)::int AS today,COUNT(DISTINCT visitor_id) FILTER (WHERE started_at >= now()-interval '7 days')::int AS week,COUNT(DISTINCT visitor_id) FILTER (WHERE started_at >= now()-interval '30 days')::int AS month,COALESCE(round(avg(engagement_seconds)),0)::int AS avg_seconds,(SELECT count(*)::int FROM (SELECT visitor_id FROM portfolio_visits GROUP BY visitor_id HAVING count(*)>1) repeat_visitors) AS returning FROM portfolio_visits`,
 db`WITH dates AS (SELECT generate_series((now() AT TIME ZONE 'Asia/Tbilisi')::date-(${d}::int-1),(now() AT TIME ZONE 'Asia/Tbilisi')::date,interval '1 day')::date AS date_key), totals AS (SELECT (started_at AT TIME ZONE 'Asia/Tbilisi')::date AS date_key,count(*)::int visits,count(DISTINCT visitor_id)::int visitors FROM portfolio_visits WHERE started_at >= now()-make_interval(days=>${d}+1) GROUP BY 1) SELECT dates.date_key::text AS "day",COALESCE(totals.visits,0) visits,COALESCE(totals.visitors,0) visitors FROM dates LEFT JOIN totals USING(date_key) ORDER BY date_key`,
 db`SELECT event_type,target,count(*)::int views FROM portfolio_events WHERE created_at>=now()-make_interval(days=>${d}) GROUP BY event_type,target ORDER BY views DESC,target LIMIT 100`,
 db`SELECT v.session_id,v.visitor_id,v.started_at,v.last_seen_at,v.engagement_seconds,v.device,v.source,COALESCE((SELECT json_agg(json_build_object('type',e.event_type,'target',e.target,'at',e.created_at) ORDER BY e.created_at) FROM portfolio_events e WHERE e.session_id=v.session_id),'[]'::json) events FROM portfolio_visits v WHERE v.started_at>=now()-make_interval(days=>${d}) ORDER BY started_at DESC LIMIT 60`,
 db`SELECT device,count(*)::int visits FROM portfolio_visits WHERE started_at>=now()-make_interval(days=>${d}) GROUP BY device ORDER BY visits DESC`,
 db`SELECT source,count(*)::int visits FROM portfolio_visits WHERE started_at>=now()-make_interval(days=>${d}) GROUP BY source ORDER BY visits DESC`
 ]);return {summary:summary[0],daily,top,latest,devices,source,timezone:'Asia/Tbilisi'};
}
export default {async fetch(req){
 const p=new URL(req.url).pathname;const origin=req.headers.get('origin');
 if(p==='/collect'){if(!origins.has(origin))return out({error:'Origin not allowed'},403);const h={'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});try{return await ingest(req,h)}catch{return out({error:'Unavailable'},503,h)}}
 if(p==='/'||p==='/admin')return new Response(dashboard,{headers:{...baseHeaders,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
 if(p==='/health')return out({ok:true,service:'portfolio-analytics'});
 if(req.method==='POST'&&!ownOrigin(req))return out({error:'Forbidden'},403);
 try{
  if(p==='/login/send'&&req.method==='POST'){
   if(!key||!OWNER||!EMAIL)return out({error:'Not configured'},503);
   if(!await throttle('otp-send',900,3))return out({error:'Please wait 15 minutes before requesting another code.'},429,{'retry-after':'900'});
   const b=await body(req);if(b.email?.trim().toLowerCase()!==EMAIL)return out({error:'Unable to send code'},400);
   const r=await authRequest('/email-otp/send-verification-otp',{email:EMAIL,type:'sign-in'});return r.ok?out({ok:true}):out({error:'Email service unavailable'},503);
  }
  if(p==='/login/verify'&&req.method==='POST'){
   if(!key||!OWNER||!EMAIL)return out({error:'Not configured'},503);
   if(!await throttle('otp-verify',900,10))return out({error:'Too many attempts. Try again later.'},429,{'retry-after':'900'});
   const b=await body(req);if(!/^\d{6}$/.test(b.otp||''))return out({error:'Enter the six-digit code'},400);
   const r=await authRequest('/sign-in/email-otp',{email:EMAIL,otp:b.otp});if(!r.ok)return out({error:'Invalid or expired code'},401);
   const data=await r.json();if(data.user?.id!==OWNER||data.user?.email?.toLowerCase()!==EMAIL||data.user?.emailVerified!==true)return out({error:'Unauthorized'},403);
   const val=Math.floor(Date.now()/1000+3600)+'.'+randomBytes(24).toString('base64url');return out({ok:true},200,{'set-cookie':cookie(val+'.'+hmac(val),3600)});
  }
  if(p==='/logout'&&req.method==='POST')return out({ok:true},200,{'set-cookie':cookie('',0)});
  if(p==='/report'&&req.method==='GET'){if(!session(req))return out({error:'Sign in required'},401);return out(await report(Number(new URL(req.url).searchParams.get('days'))||30));}
  return out({error:'Not found'},404);
 }catch{return out({error:'Service temporarily unavailable'},503)}
}};
