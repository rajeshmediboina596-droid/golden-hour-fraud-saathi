// Vercel serverless entry. The static site is served by Vercel's CDN; every /api/* request
// is rewritten here (vercel.json) and handled by the same Express app that Docker runs.
// `npm run build` compiles server/ to dist-server/ before Vercel packages this function.
// Keys (SARVAM_API_KEY, ANTHROPIC_API_KEY) come from the Vercel project's environment variables.
import { createApp } from '../dist-server/index.js';

export default createApp();
