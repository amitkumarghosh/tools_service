import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();

const host = process.env.HOST || '127.0.0.1';

app.listen(config.port, host, () => {
  console.log(`Service Manager API listening on http://${host}:${config.port}`);
});
