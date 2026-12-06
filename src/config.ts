/**
 * Central API base URL for HireFlow backend requests.
 * Uses VITE_API_URL in production (e.g. Render) and falls back to localhost:5000 locally.
 */
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');
