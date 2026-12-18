  } else if (path === "/api/manage/comment-settings") {
    const current=rrCommentSettings(ledger),keys=['enabled','requireApproval','spamProtection','flagLinksPhones','membersOnly'];
    if(input.settingsVersion!==current.version)bad5('Comment settings changed. Review the current settings before saving.',409);
    if(!input.settings||keys.some(k=>typeof input.settings[k]!=='boolean'))bad5('Check all comment moderation settings.');
    m.settings.commentModeration={...Object.fromEntries(keys.map(k=>[k,input.settings[k]])),version:current.version+1};description='Comment moderation settings saved';result={settingsVersion:current.version+1};
  } else if (path === "/api/manage/comment") {
    const deleting=input.action==='delete',items=input.items||[{id:input.id,version:input.version}];
    if(!Array.isArray(items)||!items.length||items.length>1000||new Set(items.map(c=>c.id)).size!==items.length||items.some(c=>!/^[a-f0-9]{48}$/.test(c.id||'')||!Number.isSafeInteger(c.version)||c.version<1))bad5('Select saved comments to moderate.');
    if(deleting&&input.confirmDelete!==true)bad5('Confirm permanent deletion of the selected comments.');
    if(!deleting&&!['pending','approved','hidden','spam'].includes(input.status))bad5('Choose Pending, Approved, Hidden or Spam.');
    const matched=await first6("SELECT count(*) AS n FROM customer_comments c JOIN json_each(?) i ON c.id=json_extract(i.value,'$.id') AND c.version=json_extract(i.value,'$.version') WHERE c.workspace_id=?",JSON.stringify(items),row.id);if(matched.n!==items.length)bad5('A selected comment changed. Refresh and try again. No selected comments were changed.',409);
    commentChange={items,status:input.status,deleting,claim:opaque()};m.lastCommentClaim=commentChange.claim;result={commentIds:items.map(c=>c.id),action:deleting?'deleted':input.status};description=items.length+' customer comment'+(items.length===1?'':'s')+' '+(deleting?'permanently deleted':input.status);
