// Centralized API base URL
// Reads from VITE_API_URL env variable
// - In dev: http://localhost:5050 (from .env)
// - In production: set in .env.production
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5050';

export default API_BASE;
