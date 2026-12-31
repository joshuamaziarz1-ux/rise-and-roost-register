"""Reproduce targeted edits to the captured runtime; never deploys or rebuilds."""
import argparse,json,pathlib,subprocess,hashlib
p=argparse.ArgumentParser();p.add_argument('--out',required=True);args=p.parse_args();root=pathlib.Path(__file__).resolve().parent
base=subprocess.check_output(['git','show','977ab7a235808d710b13b7ecf1e366d79e7a7a95:website/runtime-current/worker.mjs'],cwd=root)
assert hashlib.sha256(base).hexdigest()=='8ffc32d882c3f4a1c117b6cfd4233462f18b6311e1f31eb3ae003b32131fd0eb'
s=base.decode();marker='const postOrderAssets = ';i=s.index(marker)+len(marker);assets,n=json.JSONDecoder().raw_decode(s[i:]);prefix,suffix=s[:i],s[i+n:];actions=[]
for owner in ['scheduling','checkout','orders','intro','availability','notice-editor','category','kitchen','weekly','stability','pickup-completion','studio-design','product-photos','mobile-nav','cash-members','comments','gifts','navigation','finance-mail','gift-policy','gift-page-clarity','digital-gift-electronic-payment','gift-studio-usability','gift-dashboard','home-header','pickup-deadline-fix','required-payment','payment-eligibility','postorder-payment','checkout-policy','gift-button','studio-verify-cash','simple-sales','all-preorder-two-days','closed-window-basket','website-analytics','studio-push','simple-calendar','calendar-mobile']:
 for op in json.loads((root/'patches'/(owner+'.json')).read_text())['operations']:
  target=op['target']
  if target=='manage-action':actions.append(op);continue
  if target=='server':assert prefix.count(op['old'])==1;prefix=prefix.replace(op['old'],op['new'],1)
  elif op.get('old') is None:assert target not in assets;assets[target]=op['new']
  else:assert assets[target].count(op['old'])==1;assets[target]=assets[target].replace(op['old'],op['new'],1)
if actions:
 anchor='if (["/api/manage/order-delete-prepare", "/api/manage/order-delete", "/api/manage/order-restore"].includes(path)) {';assert prefix.count(anchor)==1
 branches=''.join('if(path==='+json.dumps(op['path'])+'){\n'+op['new']+'\n  }else 'for op in actions);prefix=prefix.replace(anchor,branches+anchor,1)
result=(prefix+json.dumps(assets)+suffix).encode();expected=json.loads((root/'release.json').read_text())['candidateSHA256'];assert hashlib.sha256(result).hexdigest()==expected
pathlib.Path(args.out).write_bytes(result);print('PASS exact candidate reproduction:',expected)
