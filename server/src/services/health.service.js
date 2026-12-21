import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

/** Confirms the database answers a ping. */
export async function checkHealth() {
  try {
    await mongoose.connection.db.admin().ping();
  } catch {
    throw new AppError(500, 'DB_UNAVAILABLE', 'Database is not reachable');
  }
  return { status: 'ok', db: 'up' };
}
