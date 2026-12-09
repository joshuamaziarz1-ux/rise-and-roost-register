// Studio-only transport. Never retry a write: its operation ID resolves uncertain saves.
export const STUDIO_READ_TIMEOUT_MS = 15000;
export const authenticationRequired = error => error?.authenticationRequired === true || [401, 403].includes(error?.status);
export async function studioRequest(path, data, { workspaceId, timeoutMs = data === undefined ? STUDIO_READ_TIMEOUT_MS : path.includes('/upload') ? 90000 : 30000 } = {}) {
  const controller = new AbortController();
  let timer;
  const unavailable = 'Studio is temporarily unavailable. Your unsaved changes are kept. Reconnecting automatically.';
  const expired = 'Your Studio sign-in needs renewal. Your unsaved changes are kept. Sign in to Studio in a new tab, then check connection.';
  const fail = (message, properties) => Object.assign(new Error(message), properties);
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(fail('Studio took too long to respond. Your unsaved changes are kept. Reconnecting automatically.', { timedOut: true }));
      controller.abort();
    }, timeoutMs);
  });
  const perform = async () => {
    const headers = workspaceId ? { 'X-RR-Workspace': workspaceId } : {};
    const response = await fetch(path, {
      credentials: 'same-origin', cache: 'no-store', redirect: 'manual', signal: controller.signal,
      ...(data === undefined ? { headers } : { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data) }),
    });
    const redirect = response.type === 'opaqueredirect' || response.status >= 300 && response.status < 400;
    if (redirect) throw fail(expired, { status: response.status, authenticationRequired: true });
    const text = await response.text();
    let result;
    try { result = JSON.parse(text); }
    catch {
      const auth = [401, 403].includes(response.status) || response.ok && /cloudflare\s*access|cloudflareaccess\.com|cdn-cgi\/access/i.test(text);
      throw fail(auth ? expired : unavailable, { status: response.status, authenticationRequired: auth, invalidResponse: true });
    }
    if (!response.ok) {
      const auth = [401, 403].includes(response.status);
      throw fail(auth ? expired : result?.error || unavailable, { status: response.status, authenticationRequired: auth, previewAccessRequired: result?.previewAccessRequired === true });
    }
    return result;
  };
  try { return await Promise.race([perform(), deadline]); }
  finally { clearTimeout(timer); }
}
