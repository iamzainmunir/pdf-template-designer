import mongoose from 'mongoose';

export async function connectDb(uri: string): Promise<void> {
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

/** Use before any DB operation; if false, return 503 with a clear message instead of buffering. */
export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
