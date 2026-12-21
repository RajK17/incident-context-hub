import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from '../../src/config/db.js';

let memoryServer;

export async function startDb() {
  memoryServer = await MongoMemoryServer.create();
  await connectDb(memoryServer.getUri());
}

/** Goes through the driver, so the timeline's append-only hooks do not block test cleanup. */
export async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopDb() {
  await disconnectDb();
  await memoryServer.stop();
}
