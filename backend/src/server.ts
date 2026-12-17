import 'dotenv/config';
import { createApp } from './app.js';
import { getEnv } from './config/env.js';

const env = getEnv();
createApp().listen(env.PORT, () => console.log(`[api] WAHD Furniture API listening on :${env.PORT}`));
