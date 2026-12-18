from pathlib import Path
import json,shutil,hashlib
R=Path('/workspace/mixed-pickups');W=R/'workstreams/finance-mail';D=R/'source-sync/website/runtime-current';candidate=R/'finance-mail-release/candidate.mjs'
for name in ['finance-results.json','integration-results.json','gift-regression-results.json','mail-lifecycle-results.json','ui-iphone-results.json','ui-results.json']:
 assert json.loads((W/name).read_text())['passed'],name
shutil.copy(candidate,D/'worker.mjs');shutil.copy(R/'finance-mail-release/hosted-beta.mjs',D/'hosted-beta.mjs');shutil.copy(W/'patch.json',D/'patches/finance-mail.json')
s=candidate.read_text();i=s.index('const postOrderAssets = ')+len('const postOrderAssets = ');assets,_=json.JSONDecoder().raw_decode(s[i:]);changed=[op['target']for op in json.loads((W/'patch.json').read_text())['operations']if op['target']!='server']
for name in changed:(D/'modules'/name.lstrip('/')).write_text(assets[name])
T=D/'workstreams/finance-mail';T.mkdir(parents=True,exist_ok=True)
for p in W.iterdir():
 if p.is_file()and p.suffix in ['.mjs','.py','.sql','.json','.css','.md','.png']:shutil.copy(p,T/p.name)
shutil.copy(W/'email-schema.sql',D/'migrations/gift-email-templates-v1.sql');shutil.copy(W/'RELEASE.md',R/'source-sync/website/FINANCE_GIFT_EMAILS.md')
p=D/'assemble.py';p.write_text(p.read_text().replace("'gifts','navigation']","'gifts','navigation','finance-mail']"))
p=D/'release.json';v=json.loads(p.read_text());v.update(release='sales-reports-gift-email-templates',status='beta-prepared-production-approval-required',candidateSHA256=hashlib.sha256(candidate.read_bytes()).hexdigest(),candidateBytes=candidate.stat().st_size,hostedBetaSHA256=hashlib.sha256((R/'finance-mail-release/hosted-beta.mjs').read_bytes()).hexdigest(),productionDeploymentAuthorized=False,authorization='Existing beta only. Explicit fictional email test authorized to configured recipient; normal beta customer delivery stays disabled. Final production approval is required.');p.write_text(json.dumps(v,indent=2)+'\n')
print('PASS scoped source, reproducible patch, additive migration, focused results and release notes saved')
