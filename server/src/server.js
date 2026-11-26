const app = require('./app');
const { env, validateRuntimeEnv } = require('./config/env.config');
const { connectDB, disconnectDB } = require('./config/db.config');

let server;

async function bootstrap() {
  const missingEnv = validateRuntimeEnv();
  if (missingEnv.length > 0) {
    console.error(`[Server] Missing required environment variables: ${missingEnv.join(', ')}`);
    process.exit(1);
  }

  await connectDB();

  server = app.listen(env.PORT, () => {
    const modeLabel = env.OFFLINE_MODE ? 'OFFLINE MODE' : 'ONLINE MODE';
    console.log(`[Server] ArchivIT API listening on port ${env.PORT} (${env.NODE_ENV}, ${modeLabel})`);
  });
}

async function shutdown(signal) {
  console.log(`\n[Server] ${signal} received. Closing HTTP server and database connection...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

bootstrap().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
