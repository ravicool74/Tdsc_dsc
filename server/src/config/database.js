import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let dbMode = 'unconnected';

export const getDbMode = () => dbMode;

export const connectDatabase = async () => {
  mongoose.set('strictQuery', true);

  if (env.mongodbUri) {
    await mongoose.connect(env.mongodbUri, {
      autoIndex: true,
    });
    dbMode = 'mongodb_atlas';
    console.log('[DB] Connected to MongoDB Atlas / configured URI');
    return;
  }

  if (env.nodeEnv === 'production' && !env.useInMemoryDb) {
    throw new Error('MONGODB_URI is required in production environment.');
  }

  if (env.useInMemoryDb || env.nodeEnv === 'test') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'triveni_dsc_dev' },
    });
    const uri = memoryServer.getUri();
    await mongoose.connect(uri, { autoIndex: true });
    dbMode = 'in_memory_dev';
    console.log(`[DB] Connected to local in-memory MongoDB (${env.nodeEnv} fallback; set MONGODB_URI for Atlas)`);
    return;
  }

  throw new Error('No MONGODB_URI provided and USE_IN_MEMORY_DB is not enabled.');
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  dbMode = 'unconnected';
};
