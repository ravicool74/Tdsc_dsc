import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { ensureBaseDefaults, seedDemoData } from './seeds/seedData.js';

const startServer = async () => {
  try {
    await connectDatabase();
    if (env.nodeEnv === 'development') {
      await seedDemoData();
    } else {
      await ensureBaseDefaults();
    }

    app.listen(env.port, () => {
      console.log(`========================================================`);
      console.log(`TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED`);
      console.log(`API Server running on http://localhost:${env.port}`);
      console.log(`Environment: ${env.nodeEnv}`);
      console.log(`========================================================`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err);
    process.exit(1);
  }
};

startServer();
