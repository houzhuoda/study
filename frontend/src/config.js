// API Configuration
// Uses VITE_API_URL environment variable if set.
// On Aliyun (same domain via nginx), leave it unset to use relative paths.
const SAME_ORIGIN = '';

function resolveApiUrl(rawValue) {
  const value = (rawValue || '').trim().replace(/\/+$/, '');
  if (!value) return SAME_ORIGIN;

  try {
    const { protocol } = new URL(value);
    if (protocol !== 'http:' && protocol !== 'https:') throw new Error('unsupported protocol');
  } catch {
    console.error(
      `Invalid VITE_API_URL: ${JSON.stringify(rawValue)}. ` +
        `Set it to a bare origin such as http://8.130.156.139, or leave it unset ` +
        `when the API is served from the same domain. Falling back to relative paths.`
    );
    return SAME_ORIGIN;
  }

  return value;
}

export const API_URL = resolveApiUrl(import.meta.env.VITE_API_URL);
