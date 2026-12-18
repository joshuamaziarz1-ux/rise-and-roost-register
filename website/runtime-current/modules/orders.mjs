import{rrText}from'./website-content.mjs';
export const paymentLabels = {
  get awaiting_cash(){return rrText("copy_761c65ad5a6e","Awaiting Cash at Pickup");},
  get closed_unpaid(){return rrText("copy_edee3669e098","Closed Unpaid / Not Picked Up");},
  get not_required(){return rrText("copy_7ea7a407d107","No payment required");},
  get not_collected(){return rrText("copy_94c3e6b1a106","Awaiting Payment Verification");},
  get reported(){return rrText("copy_94c3e6b1a106","Awaiting Payment Verification");},
  get verified(){return rrText("copy_bcc0aa5fde04","Payment Verified");},
  get refunded(){return rrText("copy_62c5f6e5a014","Refunded · independently recorded");},
  get partially_refunded(){return rrText("copy_b7ecf160c789","Partially refunded · independently recorded");},
};
export const fulfillmentLabels = {
  get pending(){return rrText("copy_4d7391a5dfc3","Order Received");},
  get preparing(){return rrText("copy_a664544f49e4","Preparing Your Order");},
  get ready(){return rrText("copy_f67c0ab470d9","Ready for Pickup");},
  get "picked-up"(){return rrText("copy_f2dd8c051780","Picked Up");},
  get canceled(){return rrText("copy_00396b8a1d3c","Canceled");},
};
export const notificationLabels = {
  get delivered(){return rrText('gift_email_delivery_confirmed','Email service confirmed delivery');},
  get simulated(){return rrText('gift_email_beta_simulation','Beta email simulation; no customer email was sent');},
  get review(){return rrText('gift_email_delivery_review','Email delivery needs review; use your order page for updates');},
  get quota_paused(){return rrText("copy_b5deca15f0dc","Email is temporarily paused; save your confirmation and use this order page");},
  get queued(){return rrText("copy_89f3dccfa84e","Email queued");},
  get sending(){return rrText("copy_00d7b1e2e985","Email submission pending");},
  get retry(){return rrText("copy_82db2a386f63","Email submission will retry");},
  get accepted(){return rrText("copy_2a4d211f34a1","Email service accepted the message; delivery is not confirmed");},
  get failed(){return rrText("copy_ffc90b2f62aa","Email could not be submitted; check your status page");},
  get suppressed(){return rrText("copy_c396302e41ee","Email update no longer applies; check your order page");},
  get invalid(){return rrText("copy_1d122b76db4a","Email address is missing or invalid");},
  get expired(){return rrText("copy_34acd80c1102","Email submission could not be confirmed; check your status page");},
};
export const eventLabels = {
  get canceled(){return rrText("copy_92a6765241f0","Order Canceled");},
  get forfeited(){return rrText("copy_2774cc9a4120","Pickup Forfeited");},
  get received(){return rrText("copy_4d7391a5dfc3","Order Received");},
  get verified(){return rrText("copy_bcc0aa5fde04","Payment Verified");},
  get preparing(){return rrText("copy_a664544f49e4","Preparing Your Order");},
  get ready(){return rrText("copy_f67c0ab470d9","Ready for Pickup");},
};
export function trackingPath(workspaceId, order) {
  return order.trackingKey
    ? `/orders/${workspaceId}/${order.id}#access=${order.trackingKey}`
    : "";
}
export function stages(order) {
  return [
    [rrText("copy_4d7391a5dfc3","Order Received"), order.at],
    [rrText("copy_bcc0aa5fde04","Payment Verified"), order.paymentVerifiedAt],
    [rrText("copy_a664544f49e4","Preparing Your Order"), order.preparingAt],
    [rrText("copy_f67c0ab470d9","Ready for Pickup"), order.readyAt],
  ];
}
