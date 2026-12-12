from pathlib import Path
import json
R=Path('/workspace/mixed-pickups');W=R/'workstreams/studio-design';A=R/'pickup-release/effective-assets';ops=[]
def op(t,o,n):ops.append(dict(target=t,old=o,new=n))
op('/management-theme.css',None,(W/'management-theme.css').read_text())
op('/management.mjs',"  document.title = 'Rise & Roost Website Studio';", "  if(!document.querySelector('link[data-studio-design]'))document.head.append(h('link',{rel:'stylesheet',href:'/management-theme.css', 'data-studio-design':true}));\n  document.title = 'Rise & Roost Website Studio';")
s=(A/'management.mjs').read_text();start=s.index('  function orderCards(items) {');end=s.index('  function attentionPills(',start);old=s[start:end]
new="""  function orderCards(items) {
    if(!items.length)return [empty('No matching orders.')];
    return [h('div',{class:'ms-order-cards'},items.map(o=>h('article',{class:'ms-order-card rr-studio-card','data-studio-key':'order:'+o.id},
      h('div',{class:'rr-studio-order-heading'},h('h2',{},o.customer?.name||'Guest customer'),pill(fulfillmentLabels[o.status])),
      h('div',{class:'rr-studio-order-meta'},h('a',{class:'rr-studio-order-number',href:'#Orders',onclick:e=>{e.preventDefault();go('Orders',o.id)}},o.orderNumber),h('span',{class:'rr-studio-order-pickup'},pickupArrangement(o))),attentionPills(o),
      h('ul',{class:'rr-studio-order-products'},o.lines.map(l=>h('li',{},l.qty+' × '+l.name+(l.variant&&l.variant!=='Standard'?' · '+l.variant:'')))),
      h('div',{class:'rr-studio-order-footer'},h('span',{class:'ms-note'},(o.selectedPaymentMethod==='cash_pickup'?'Cash at Pickup · ':'')+(paymentLabels[o.paymentStatus]||'Awaiting Payment')),h('strong',{class:'rr-studio-total'},'Order total: '+money(o.total)),button('Open order',()=>go('Orders',o.id),{class:'ms-secondary','aria-label':'Open '+(o.customer?.name||'customer')+' order '+o.orderNumber}))
    )))];
  }
"""
op('/management.mjs',old,new)
# The approved Ready page becomes a consumer of the shared tokens, preserving its geometry.
s=(A/'ready-pickups.mjs').read_text();a=s.index(" if(!document.querySelector('style[data-ready-pickups]'))");b=s.index(' const rows=',a)
old=s[a:b];new=old.replace('max-width:1100px','max-width:1100px').replace('border:1px solid #c9d2bf','border:1px solid var(--studio-border,#c9d2bf)').replace('border-radius:9px','border-radius:var(--studio-card-radius,9px)').replace('background:#fffdf7','background:var(--studio-card,#fffdf7)').replace('padding:18px;margin:14px 0','padding:var(--studio-card-padding,18px);margin:var(--studio-card-gap,14px) 0').replace('font-size:22px','font-size:var(--studio-title,22px)').replace('font-size:18px','font-size:var(--studio-label,18px)').replace('min-height:48px','min-height:var(--studio-touch,48px)').replace('font-size:21px','font-size:var(--studio-title,21px)')
op('/ready-pickups.mjs',old,new)
(W/'patch.json').write_text(json.dumps(dict(owner='studio-design',operations=ops),indent=2))
