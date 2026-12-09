// Isolated review transport only. The release candidate is never modified.
import {createServer,request as httpRequest} from 'node:http';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {qaFixture} from './workstreams/qa/fixture.mjs';
const realNow=Date.now,started=realNow(),f=await qaFixture();f.env.PICKUP_REQUESTS_ENABLED='true';
const t=await f.splitTime();Date.now=()=>t.at+(realNow()-started);
assertIsolated();
function assertIsolated(){if(f.env.ORDER_EMAIL_ENABLED==='true'||f.env.RESEND_API_KEY)throw Error('Review server cannot have live email credentials.');}
const hash=createHash('sha256').update(readFileSync(process.env.RR_CANDIDATE_MODULE)).digest('hex');
const banner='<div style="position:relative;z-index:2147483647;padding:10px;text-align:center;background:#edf1e7;color:#263b30;font:14px system-ui">PRIVATE BETA · Synthetic orders and a test clock · No real payments or emails · <a href="/studio#Orders">Test Studio</a></div>';
const guard='<script>document.addEventListener("click",function(e){const a=e.target.closest("a");if(a&&new URL(a.href,location.href).origin!==location.origin)e.preventDefault();},true);</script>';
const server=createServer((req,res)=>{
 if(req.url==='/__beta_health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({beta:true,syntheticDataOnly:true,realPayments:false,realEmail:false,candidateSHA256:hash}));return;}
 if(req.url.startsWith('/__beta_no_payments')){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Beta payment simulation</title><h1>Beta payment simulation</h1><p>No money was requested or transferred. Return to your original order tab to continue.</p>');return;}
 const upstream=new URL(req.url,f.origin),headers={...req.headers,host:upstream.host,origin:f.origin,'x-synthetic-owner':'a'};
 const proxy=httpRequest(upstream,{method:req.method,headers},response=>{const chunks=[];response.on('data',b=>chunks.push(b));response.on('end',()=>{let body=Buffer.concat(chunks);const type=response.headers['content-type']||'';if(type.includes('text/html'))body=Buffer.from(body.toString().replace(/<body([^>]*)>/i,'<body$1>'+banner+guard));if(upstream.pathname==='/payment-tiles.mjs')body=Buffer.from(body.toString().replace('const url = paymentDestination(provider, destination);',"const url = location.origin+'/__beta_no_payments?method='+encodeURIComponent(provider);"));const h={...response.headers,'cache-control':'no-store','x-robots-tag':'noindex, nofollow','content-length':body.length};delete h['content-encoding'];delete h['transfer-encoding'];res.writeHead(response.statusCode,h);res.end(body);});});
 proxy.on('error',()=>{res.writeHead(502);res.end('Beta service unavailable. No production request was made.');});req.pipe(proxy);
});
server.listen(3000,'0.0.0.0',()=>{writeFileSync('beta-running.json',JSON.stringify({port:3000,candidateSHA256:hash,syntheticDataOnly:true,productionChanged:false},null,2));console.log('Private synthetic beta ready on configured app port 3000; production untouched.');});
const renew=setInterval(async()=>{const token=await f.auth.mint({expiresAt:Math.floor(Date.now()/1000)+3600});f.setOwnerToken('a',token)},20*60000);renew.unref();
process.on('SIGTERM',()=>server.close(async()=>{await f.close();process.exit(0)}));
