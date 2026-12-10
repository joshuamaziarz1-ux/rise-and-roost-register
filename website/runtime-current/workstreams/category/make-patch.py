from pathlib import Path
import json
R=Path('/workspace/mixed-pickups')
s=(R/'notice-release/effective-assets/ordering-deadlines.mjs').read_text()
old=s[s.index('function rrOrderingFamily('):s.index('export function rrOrderingDays')]
new='''function rrOrderingFamily(product,document={}){
 if(!product)return null;
 const category=String((document.productCategories||[]).find(c=>c.id===product.categoryId)?.name||'').trim();
 if(/^sourdough$/i.test(category))return 'bread';
 if(/cookies?|cinnamon\\s+rolls?|coffee\\s+cake|cakes?|brownies?|muffins?|pastr(?:y|ies)|scones?|baked\\s+goods/i.test(category))return 'other';
 return sellingMethod(product)==='preorder'||product.productType==='assortment'?'other':null;
}
'''
ops=[dict(target=t,old=old,new=new) for t in ['server','/ordering-deadlines.mjs']]
(R/'workstreams/category/patch.json').write_text(json.dumps(dict(owner='category',operations=ops),indent=2))
