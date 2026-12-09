import{rrMessage}from'./website-content.mjs';
import {bindNode,visualPreview,previewFetch,setText,isTagged} from './visual-source.mjs';
if(visualPreview)window.fetch=previewFetch(window.fetch.bind(window));
export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith("aria-") && typeof value === "boolean") { node.setAttribute(key, String(value)); continue; }
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "style") {
      for (const [property, entry] of Object.entries(value)) {
        if (property.startsWith("--")) node.style.setProperty(property, entry);
        else node.style[property] = entry;
      }
    } else if (key === "class") node.className = value;
    else if (key === "value" || key === "checked" || key === "disabled")
      node[key] = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const [key,value] of Object.entries(attrs)) if(["src","placeholder"].includes(key))bindNode(node,value,key);
  for (const child of children.flat(Infinity))
    if (child !== undefined && child !== null && child !== false) {
      const element=child instanceof Node ? child : document.createTextNode(String(child));if(!(child instanceof Node))bindNode(element,child);node.append(element);
    }
  return node;
}
export const button = (label, action, attrs = {}) =>
  h("button", { type: "button", onclick: action, ...attrs }, label);
export function notify(message, error = false) {
  const box = document.querySelector("#notice");
  setText(box,rrMessage(message));
  box.className = error ? "error visible" : "visible";
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => (box.className = ""), error ? 12000 : 5000);
}
export async function request(path, data, { workspaceId } = {}) {
  if (path.startsWith('/studio/api/') || path === '/api/studio-info' && typeof location !== 'undefined' && location.pathname.startsWith('/studio')) {
    return (await import('./studio-request.mjs')).studioRequest(path, data, { workspaceId });
  }
  const headers = workspaceId ? { "X-RR-Workspace": workspaceId } : {};
  const response = await fetch(
    path,
    data === undefined
      ? { cache: "no-store", headers }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify(data),
        },
  );
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The website is temporarily unavailable. Please try again. Your unsaved edits are still in this tab.");
  }
  if (!response.ok)
    throw Object.assign(new Error(result.error || "Please try again."), {
      status: response.status,
      previewAccessRequired: result.previewAccessRequired === true,
    });
  return result;
}
export const guard =
  (fn) =>
  async (...args) => {
    try {
      return await fn(...args);
    } catch (error) {
      notify(error.message, true);
    }
  };
export function field(label, value, change, options = {}) {
  const { type = "text", choices, ...rest } = options;
  const input = choices
    ? h(
        "select",
        { ...rest, onchange: (e) => change(e.target.value) },
        choices.map((choice) =>
          h(
            "option",
            {
              value: choice.value ?? choice,
              selected: (choice.value ?? choice) === value,
            },
            choice.label ?? choice,
          ),
        ),
      )
    : h(type === "textarea" ? "textarea" : "input", {
        type: type === "textarea" ? undefined : type,
        value,
        ...rest,
        oninput: (e) =>
          change(type === "checkbox" ? e.target.checked : e.target.value),
      });
  if (type === "checkbox") input.checked = value;
  input.setAttribute("aria-label", label);
  return h("label", { class: "field" }, h("span", {}, label), input);
}
