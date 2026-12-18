function rrCommentSettings(ledger={}){const v=ledger.management?.settings?.commentModeration||{};return {enabled:v.enabled!==false,requireApproval:v.requireApproval!==false,spamProtection:v.spamProtection!==false,flagLinksPhones:v.flagLinksPhones!==false,membersOnly:v.membersOnly===true,version:Number.isSafeInteger(v.version)?v.version:0};}
function rrCommentPublic(ledger,env){return {...rrCommentSettings(ledger),turnstileSiteKey:env.TURNSTILE_SITE_KEY||'',protectionReady:!!(env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY)};}
function rrCommentText(doc,key){return doc.contentCopy?.['copy_comment_notice_'+key]??rrCommentMessages[key];}
function rrCommentClean(value){return typeof value==='string'?value.normalize('NFKC').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'').replace(/<[^>]*>/g,'').replace(/[\x00-\x08\x0b-\x1f\x7f\u200b-\u200d\ufeff]/g,'').replace(/\r\n?/g,'\n').trim():'';}
function rrCommentSuspicious(name,body,raw,settings){const text=name+' '+body;return settings.flagLinksPhones&&(/https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|biz|info|xyz|top)\b/i.test(text)||/(?:\+?\d[\s().-]*){7,}/.test(text))||settings.spamProtection&&(/<\s*(?:script|iframe|img|svg)|javascript:|onerror\s*=/i.test(raw)||/\b(?:crypto|bitcoin|forex|casino|viagra|payday loan|guaranteed income|earn \$|work from home|seo services)\b/i.test(text)||/(.)\1{12}/.test(text));}
async function rrVerifyComment(request,env,token,doc){
 if(!env.TURNSTILE_SECRET_KEY||!env.TURNSTILE_SITE_KEY)fail6(rrCommentText(doc,'unavailable'),503);
 if(typeof token!=='string'||!token||token.length>2048)fail6(rrCommentText(doc,'verify'),400);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);let result;
 try{const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET_KEY,response:token,remoteip:request.headers.get('CF-Connecting-IP')||undefined}),signal:controller.signal});if(!r.ok)throw Error();result=await r.json();}catch{fail6(rrCommentText(doc,'unavailable'),503);}finally{clearTimeout(timer);}
 const hosts=(env.TURNSTILE_HOSTNAMES||new URL(request.url).hostname).split(',').map(s=>s.trim().toLowerCase());const age=Date.now()-Date.parse(result.challenge_ts);
 if(result.success!==true||result.action!=='customer_comment'||!hosts.includes(String(result.hostname).toLowerCase())||!Number.isFinite(age)||age< -60000||age>300000)fail6(rrCommentText(doc,'failed'),400);
}
async function rrPublicComments({request,db,now,input,json:reply,rateLimit,publicWorkspaceId,env}){
 const workspaceId=request.method==='GET'?new URL(request.url).searchParams.get('workspace')||publicWorkspaceId:input.workspaceId;
 if(!/^[a-f0-9]{48}$/.test(workspaceId||''))fail6('Open the comments page from this website.',404);
 let verified=false,lastDoc={};
 for(let attempt=0;attempt<3;attempt++){
  const row=await db.prepare('SELECT * FROM workspaces WHERE id=?').bind(workspaceId).first();if(!row)fail6('Open the comments page from this website.',404);
  const ledger=JSON.parse(row.ledger_json),doc=JSON.parse(row.published_json),settings=rrCommentSettings(ledger);lastDoc=doc;
  if(request.method==='GET'){const comments=(await db.prepare("SELECT name,body,created_at AS createdAt FROM customer_comments WHERE workspace_id=? AND status='approved' ORDER BY created_at DESC LIMIT 30").bind(workspaceId).all()).results;return reply({comments,settings:rrCommentPublic(ledger,env)});}
  if(!settings.enabled)fail6(rrCommentText(doc,'disabled'),403);
  const member=settings.membersOnly?await memberFor(request,db,workspaceId,Date.now(),false):null;if(settings.membersOnly&&!member)fail6(rrCommentText(doc,'members'),401);
  if(input.website)fail6(rrCommentText(doc,'retry'),400);
  if(typeof input.name!=='string'||typeof input.body!=='string'||input.name.length>500||input.body.length>6000)fail6('Add your name and a comment of 3–1,000 characters.');
  const name=rrCommentClean(input.name),body=rrCommentClean(input.body);
  if(!name||name.length>80||body.length<3||body.length>1000)fail6('Add your name and a comment of 3–1,000 characters.');
  if(input.publicConsent!==true)fail6('Please confirm your comment may be shared after review.');
  if(attempt===0){try{await rateLimit('comments:'+workspaceId,8);await rateLimit('comments-burst:'+workspaceId+':'+Math.floor(now/30000),2);}catch(e){if(e.status===429)fail6(rrCommentText(doc,'wait'),429);throw e;}}
  if(settings.spamProtection&&!verified){await rrVerifyComment(request,env,input.turnstileToken,doc);verified=true;}
  const duplicate=await db.prepare('SELECT id FROM customer_comments WHERE workspace_id=? AND lower(trim(name))=lower(?) AND lower(trim(body))=lower(?) AND created_at>?').bind(workspaceId,name,body,new Date(now-86400000).toISOString()).first();if(duplicate)return reply({status:'pending',duplicate:true,message:rrCommentText(doc,'duplicate')});
  const repeated=await db.prepare('SELECT id FROM customer_comments WHERE workspace_id=? AND lower(trim(body))=lower(?) AND created_at>?').bind(workspaceId,body,new Date(now-86400000).toISOString()).first();
  const status=repeated||rrCommentSuspicious(name,body,String(input.name)+' '+String(input.body),settings)?'spam':settings.requireApproval?'pending':'approved',id=token(),at=new Date(now).toISOString();
  const auth=settings.membersOnly?' AND '+memberWriteGuard():'';
  const result=await db.batch([db.prepare("INSERT INTO customer_comments(id,workspace_id,name,body,status,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM workspaces WHERE id=? AND ledger_version=?) AND NOT EXISTS(SELECT 1 FROM customer_comments WHERE workspace_id=? AND lower(trim(name))=lower(?) AND lower(trim(body))=lower(?) AND created_at>?) AND (SELECT count(*) FROM customer_comments WHERE workspace_id=?)<1000"+auth).bind(id,workspaceId,name,body,status,at,workspaceId,row.ledger_version,workspaceId,name,body,new Date(now-86400000).toISOString(),workspaceId,...settings.membersOnly?memberWriteArgs(workspaceId,member,Date.now()):[]),db.prepare('UPDATE workspaces SET ledger_version=ledger_version+1 WHERE id=? AND ledger_version=? AND EXISTS(SELECT 1 FROM customer_comments WHERE id=?)').bind(workspaceId,row.ledger_version,id)]);
  if(result[0].meta.changes===1)return reply({status:status==='approved'?'approved':'pending',message:rrCommentText(doc,status==='approved'?'published':'review')},201);
  if((await db.prepare('SELECT count(*) AS n FROM customer_comments WHERE workspace_id=?').bind(workspaceId).first()).n>=1000)fail6(rrCommentText(doc,'unavailable'),409);
 }
 fail6(rrCommentText(lastDoc,'retry'),409);
}
