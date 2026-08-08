// API Configuration
// Uses VITE_API_URL environment variable if set, otherwise falls back to Aliyun backend
const FALLBACK_API_URL = 'http://8.130.156.139';

function resolveApiUrl(rawValue) {
  const value = (rawValue || '').trim().replace(/\/+$/, '');
  if (!value) return FALLBACK_API_URL;

  try {
    const { protocol } = new URL(value);
    if (protocol !== 'http:' && protocol !== 'https:') throw new Error('unsupported protocol');
  } catch {
    console.error(
      `Invalid VITE_API_URL: ${JSON.stringify(rawValue)}. ` +
        `Set it to a bare origin such as https://example.com. ` +
        `Falling back to ${FALLBACK_API_URL}.`
    );
    return FALLBACK_API_URL;
  }

  return value;
}

export const API_URL = resolveApiUrl(import.meta.env.VITE_API_URL);
