function rrHasDigitalGift(order){return (order?.lines||[]).some(line=>line.giftCard===true&&line.delivery==='digital');}
export{rrHasDigitalGift};
