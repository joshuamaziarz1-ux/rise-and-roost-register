from pathlib import Path
import json,hashlib,shutil
R=Path('/workspace/mixed-pickups');D=R/'source-sync/website/runtime-current';P=R/'nav-production';N=R/'nav-release';W=R/'workstreams/navigation';marker='const postOrderAssets = '
def split(path):
 s=path.read_text();i=s.index(marker)+len(marker);a,n=json.JSONDecoder().raw_decode(s[i:]);return s[:i],a,s[i+n:]
a,old,z=split(R/'gift-release/candidate.mjs');b,new,y=split(N/'candidate.mjs');assert a==b and z==y;changed=[k for k in new if new[k]!=old.get(k)];assert set(changed)=={'/app.mjs','/navigation-appearance.mjs'}
checks=json.loads((W/'results.json').read_text());assert checks['passed'] and len(checks['checks'])==8
shutil.copy(N/'candidate.mjs',D/'worker.mjs');shutil.copy(W/'patch.json',D/'patches/navigation.json')
for name in changed:(D/'modules'/name.lstrip('/')).write_text(new[name])
T=D/'workstreams/navigation';T.mkdir(exist_ok=True)
for p in W.iterdir():
 if p.suffix in ['.py','.mjs','.json','.png']:shutil.copy(p,T/p.name)
p=D/'assemble.py';s=p.read_text();assert "'comments','gifts']"in s;p.write_text(s.replace("'comments','gifts']","'comments','gifts','navigation']"))
sha=hashlib.sha256((N/'candidate.mjs').read_bytes()).hexdigest();v=json.loads((D/'release.json').read_text());v.update(status='production-prepared-awaiting-final-approval',release='gift-cards-and-navigation-readability',candidateSHA256=sha,candidateBytes=(N/'candidate.mjs').stat().st_size,productionDeploymentAuthorized=False,navigationChangesTestedLocally=True,betaUnmodifiedForNavigation=True,humanGiftTurnstileVerified=True,authorization='User confirmed including gift cards and navigation, then explicitly instructed no production deployment until final approval.');(D/'release.json').write_text(json.dumps(v,indent=2)+'\n')
result={'passed':True,'candidateSHA256':sha,'serverIdenticalToTestedGiftCardRelease':True,'changedAssets':changed,'checks':checks['checks'],'humanGiftChallenge':{'passed':True,'evidence':'User confirmed a $100 card was added to the beta basket after the live challenge; guest checkout displayed correctly. No order or payment was requested.'},'productionMutated':False,'productionWorker':110,'rollbackVersionId':'683b2042-d9a0-444d-995d-d5d42ffb42c8','finalApprovalRequired':True};(D/'navigation-test-results.json').write_text(json.dumps(result,indent=2)+'\n');print('PASS production candidate prepared:',sha,'eight navigation checks; gift-card server unchanged; no production/beta deployment')
