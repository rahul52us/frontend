/** Tracks data requests that failed because of the network or a busy server. */
const failedRequests = new Set<string>();
const listeners = new Set<() => void>();
let inlineErrors = 0;

const notify = () => listeners.forEach((listener) => listener());

const LIST_POST = /^\/?(product|product\/search|company|buyer|auth\/me)$|\/list$/;
// Background calls the user did not ask for
const BACKGROUND = /\/?(notifications|product\/track-activity)\b/;

const getRequestKey = (config: any) => {
  const method = String(config?.method || "get").toLowerCase();
  const url = String(config?.url || "").split("?")[0];
  if (!url || BACKGROUND.test(url)) return null;
  return method === "get" || (method === "post" && LIST_POST.test(url)) ? `${method} ${url}` : null;
};

export const markLoadSucceeded = (config: any) => {
  const key = getRequestKey(config);
  if (key && failedRequests.delete(key)) notify();
};

export const markLoadFailed = (error: any) => {
  if (error?.code === "ERR_CANCELED") return;
  const status = error?.response?.status;
  if (status && status !== 429 && status < 500) return;
  const key = getRequestKey(error?.config);
  if (!key || failedRequests.has(key)) return;
  failedRequests.add(key);
  notify();
};

export const clearLoadFailures = () => {
  if (!failedRequests.size) return;
  failedRequests.clear();
  notify();
};

/** A page that shows its own error does not need the general message as well. */
export const registerInlineError = () => {
  inlineErrors += 1;
  notify();
  return () => {
    inlineErrors -= 1;
    notify();
  };
};

export const subscribeToLoadStatus = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const hasLoadFailure = () => failedRequests.size > 0 && inlineErrors === 0;
