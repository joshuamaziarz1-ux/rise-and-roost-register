from pathlib import Path
import json
R=Path('/workspace/mixed-pickups');W=R/'workstreams/kitchen';ops=[]
def op(t,o,n):ops.append(dict(target=t,old=o,new=n))
shared=(W/'kitchen-data.mjs').read_text()
op('/kitchen-data.mjs',None,shared);op('/kitchen.mjs',None,(W/'kitchen.mjs').read_text())
op('server','async function managementApi(',shared.replace('export ','')+'\nasync function managementApi(')
op('server','        scheduledOrders:rrPickupOrders(ledger2),',"        scheduledOrders:rrPickupOrders(ledger2),\n        kitchenChecklist:{items:m2.kitchenChecklist?.items||{}},")
op('server','  if (path === "/api/manage/snapshot" && request.method === "GET")',(W/'handler.mjs').read_text()+'  if (path === "/api/manage/snapshot" && request.method === "GET")')
op('server','JSON.parse(row.ledger_json).management?.operations?.find((o) => o.id === url.searchParams.get("operationId"))','[...(JSON.parse(row.ledger_json).management?.operations||[]),...(JSON.parse(row.ledger_json).management?.kitchenChecklist?.operations||[])].find((o) => o.id === url.searchParams.get("operationId"))')
op('/management.mjs',"import{createMyLibrary}","import{kitchenChecklist}from'./kitchen.mjs';\nimport{createMyLibrary}")
op('/management.mjs',"  let emailDraft = null", "  let kitchenDate='',kitchenUnverified=false;\n  const kitchen=()=>kitchenChecklist({data,date:kitchenDate,setDate:date=>{kitchenDate=date;render()},unverified:kitchenUnverified,setUnverified:value=>{kitchenUnverified=value;render()},busy:busy||!!pending,onCheck:(item,complete)=>send('kitchen-check',{key:item.key,signature:item.signature,version:item.version,complete},{successMessage:'Checklist saved.'}),openOrder:id=>go('Orders',id)});\n  let emailDraft = null")
op('/management.mjs',"view === 'Orders' ? orders() :", "view === 'Orders/Kitchen' ? kitchen() : view === 'Orders' ? orders() :")
op('/management.mjs',"label === 'Products' ? button('↳ Rearrange'", "label === 'Orders' ? button('↳ Kitchen Checklist',()=>go('Orders/Kitchen'),{class:'ms-subnav','aria-label':'Kitchen Checklist','aria-current':view==='Orders/Kitchen'?'page':undefined}) : label === 'Products' ? button('↳ Rearrange'")
op('/management.mjs',"h('h1', {}, 'Orders'), button('Export orders'", "h('h1', {}, 'Orders'),button('Kitchen Checklist',()=>go('Orders/Kitchen'),{class:'ms-secondary'}), button('Export orders'")
# Register the nested route in both direct-entry and existing Studio history lists.
s=(R/'category-release/effective-assets/management.mjs').read_text()
old="'Products/Rearrange', 'Settings/Payments'";assert s.count(old)==2
# Sequential replacements require distinct surrounding anchors.
op('/management.mjs',"if ([...primary, ...secondary, 'Products/Rearrange'", "if ([...primary, ...secondary, 'Orders/Kitchen', 'Products/Rearrange'")
op('/management.mjs',"views: [...primary, ...secondary, 'Products/Rearrange'", "views: [...primary, ...secondary, 'Orders/Kitchen', 'Products/Rearrange'")
op('/management.mjs',"view === label || label === 'More' &&", "view === label || label==='Orders'&&view==='Orders/Kitchen' || label === 'More' &&")
(W/'patch.json').write_text(json.dumps(dict(owner='kitchen',operations=ops),indent=2))
