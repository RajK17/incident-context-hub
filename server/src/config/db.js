import mongoose from 'mongoose';

/** Connects and waits until every model's indexes exist, so unique rules hold from the start. */
export async function connectDb(uri) {
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export function disconnectDb() {
  return mongoose.disconnect();
}
