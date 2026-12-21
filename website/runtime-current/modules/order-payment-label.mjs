export function orderPaymentLabel(o){const names={paypal:'PayPal',venmo:'Venmo',cashapp:'Cash App',cash_pickup:'Cash at Pickup',gift_card:'Gift Card',bank_record:'Bank Payment',cash_record:'Cash',external_record:'Independent Payment'};const selected=names[o?.selectedPaymentMethod]||(o?.total>0&&!o?.paymentVerifiedAt?'Awaiting Payment Selection':'Not selected');return (o?.giftAppliedCents?'Gift Card'+(o.total>0?' + '+selected:''):selected);}

export function orderPaymentStatus(o){return o?.paymentVerifiedAt?'Payment Verified':o?.total===0?'No Payment Required':!o?.selectedPaymentMethod?'Awaiting Payment Selection':o.selectedPaymentMethod==='cash_pickup'?'Awaiting Cash at Pickup':'Awaiting Payment Verification';}

export function orderPaymentSummary(o){return o?.selectedPaymentMethod?'Payment: '+orderPaymentLabel(o)+' · '+orderPaymentStatus(o):orderPaymentStatus(o); }
