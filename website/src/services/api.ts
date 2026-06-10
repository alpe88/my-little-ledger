/**
 * Domain services in this app are intentionally client-local today.
 *
 * Keep this module as the future transport seam for a real backend, but do not
 * default to localhost. The app must run in the browser without a server.
 */
export const api = {
  get: createServerApiError,
  post: createServerApiError,
  put: createServerApiError,
  delete: createServerApiError,
};

function createServerApiError(): never {
  throw new Error("Server API transport is disabled. Use the IndexedDB-backed services.");
}
