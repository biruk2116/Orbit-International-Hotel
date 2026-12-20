const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { initSocket } = require('./services/socket.service');
const { seedIfEmpty } = require('./seed/seedData');

const startServer = async () => {
  await connectDB();
  await seedIfEmpty();

  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.port, () => {
    console.log(`Orbit International Hotel HMS API listening on port ${env.port} (${env.nodeEnv})`);
  });
};

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
