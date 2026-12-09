import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook } from './website-content.mjs';
import { h } from './dom.mjs';

export function pickupLocation(business = {}) {
  const location = business.pickupAddress || { name: 'Rise & Roost', street: '3431 County Rd. 60', city: 'Auburn, IN 46706' };
  const destination = location.street + ', ' + location.city;
  const address = encodeURIComponent(destination);
  const android = /Android/i.test(navigator.userAgent);
  const apple = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);
  const href = android ? 'geo:0,0?q=' + address
    : apple ? 'https://maps.apple.com/?daddr=' + address
      : 'https://www.google.com/maps/dir/?api=1&destination=' + address;
  return h('section', { class: 'pickup-location', 'aria-label': rrText("copy_7be1d3aa640f",'Pickup Location') },
    h('strong', {}, rrText("copy_7be1d3aa640f",'Pickup Location')),
    h('address', {}, h('a', {
      href, 'aria-label': rrFormat("copy_866556fdacce","Get directions to {value1}, {value2}",[location.name,destination]),
      ...(android ? {} : { target: '_blank', rel: 'noopener noreferrer' }),
    }, bound(location,"name",location.name), h('br'), bound(location,"street",location.street), h('br'), bound(location,"city",location.city))));
}
