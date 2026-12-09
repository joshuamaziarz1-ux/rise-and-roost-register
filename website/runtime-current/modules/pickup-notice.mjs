import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
import { rrText, rrFormat, rrSetDocument, rrFacebook } from './website-content.mjs';
import { h, button } from "./dom.mjs";
import { pickupLabel } from "./model.mjs";
export function pickupNotice(order, respond, busy = false) {
  if(order?.pickupGroups?.length>1)return h('div',{},order.pickupGroups.map(g=>pickupNotice({...order,...g,pickupGroups:undefined},values=>respond({...values,pickupGroupId:g.id}),busy)));
  const c = order.pickupChange;
  if (!c) return null;
  return h(
    "section",
    { class: "pickup-change-notice", role: "note" },
    h("h2", {}, rrText("copy_7f92bc9f48b1","Your Pickup Date Has Changed")),
    h("p", {}, rrFormat("copy_12745bd7ff42","Original pickup: {value1}",[c.originalDate])),
    h(
      "p",
      {},
      c.replacement
        ? rrFormat("copy_b8cf5db23719","Proposed pickup: {value1}",[pickupLabel(c.replacement)])
        : rrText("copy_1df1e6322cfd","Date To Be Announced · Awaiting a makeup date"),
    ),
    h("p", {}, c.message),
    order.resolution ||
      ["canceled", "picked-up", "completed", "refunded"].includes(order.status)
      ? h("p", {}, rrText("copy_9c810941a8a6","This notice is kept with your order history."))
      : c.acknowledgement
        ? h(
            "p",
            { role: "status" },
            c.acknowledgement.response === "confirmed"
              ? rrText("copy_b0b54edca211","You confirmed the new pickup day.")
              : rrText("copy_a45733cb7b25","Danielle has been asked to help with a different arrangement. Use your private order page to contact Danielle if needed."),
          )
        : c.replacement
          ? h(
              "div",
              { class: "pickup-response-actions" },
              button(
                rrText("copy_acf48a17c6d2","The new pickup day works for me."),
                () =>
                  respond({
                    eventId: c.eventId,
                    version: c.version,
                    response: "confirmed",
                  }),
                { disabled: busy },
              ),
              button(
                rrText("copy_b1373c52475b","I need a different arrangement."),
                () =>
                  respond({
                    eventId: c.eventId,
                    version: c.version,
                    response: "alternate",
                  }),
                { disabled: busy },
              ),
            )
          : h(
              "p",
              {},
              rrText("copy_df2f7c4e92d9","Please check this page for your new pickup date. No response is needed yet."),
            ),
  );
}
