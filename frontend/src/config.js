// API Configuration
// Uses VITE_API_URL environment variable if set.
// On Aliyun (same domain via nginx), use empty string for relative paths.
// Fallback to Aliyun server for standalone deployment.
export const API_URL = import.meta.env.VITE_API_URL || '';