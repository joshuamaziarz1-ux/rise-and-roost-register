from pathlib import Path
import json,hashlib,gzip
p=Path(__file__).resolve().parent;s=(p/'worker.mjs').read_text();assets={}
for name in json.loads((p/'hosted-manifest.json').read_text())['staticTextPaths']:
 assets[name]=(p/'fixture/effective-assets'/name.lstrip('/')).read_text()
anchor='var worker_default = {';assert s.count(anchor)==1;s=s.replace(anchor,'const rrHostedBetaAssets = '+json.dumps(assets)+';\n'+anchor)
a="        if(Object.hasOwn(postOrderAssets,p)){\n          let body=postOrderAssets[p];"
b="""        const assetPath=(p==='/'||!p.includes('.')&&!p.startsWith('/api/'))?'/index.html':p;
        const bodies=Object.hasOwn(postOrderAssets,assetPath)?postOrderAssets:rrHostedBetaAssets;
        if(Object.hasOwn(bodies,assetPath)){
          let body=bodies[assetPath];"""
assert s.count(a)==1;s=s.replace(a,b)
s=s.replace("p.endsWith('.css')?'text/css':'text/javascript'","assetPath.endsWith('.css')?'text/css':assetPath.endsWith('.html')?'text/html':assetPath.endsWith('.svg')?'image/svg+xml':assetPath.endsWith('.json')||assetPath.endsWith('.webmanifest')?'application/json':'text/javascript'")
data=s.encode();(p/'hosted-beta.mjs').write_bytes(data);manifest={'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'gzipBytes':len(gzip.compress(data)),'staticTextResources':len(assets),'candidateSHA256':hashlib.sha256((p/'worker.mjs').read_bytes()).hexdigest(),'assetsBindingRetained':True,'staticTextPaths':list(assets)};assert manifest['gzipBytes']<3000000; (p/'hosted-manifest.json').write_text(json.dumps(manifest,indent=2));print(manifest)
