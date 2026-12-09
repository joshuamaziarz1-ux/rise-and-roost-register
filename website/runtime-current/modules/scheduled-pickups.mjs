import {h} from './dom.mjs';
import {pickupLabel,customerTimestamp} from './model.mjs';
import {fulfillmentLabels} from './orders.mjs';
export const splitPickups=o=>Array.isArray(o?.pickupGroups)&&o.pickupGroups.length>1;
export const pickupLines=(o,g)=>g.lines||g.lineIndexes.map(i=>o.lines[i]);
export function scheduledPickups(o){return h('div',{'aria-label':'Scheduled pickups'},(o.pickupGroups||[]).map(g=>h('section',{class:'sub-card'},h('h3',{},g.pickupChange&&!g.pickupChange.replacement?'Awaiting makeup date':pickupLabel(g.pickup)),h('p',{},g.resolution?.kind||fulfillmentLabels[g.status]||g.status),pickupLines(o,g).map(l=>h('p',{},l.qty+' × '+l.name+(l.variant?' · '+l.variant:''))),g.pickupDeadline?h('p',{class:'small-note'},'Pickup deadline: '+customerTimestamp(g.pickupDeadline)):null)));}
