import mongoose from 'mongoose';

/**
 * Shared MongoDB Atlas connection cache & Mongoose models (`api/_db.js`).
 * Prefixed with `_` so Vercel does not expose it as a serverless HTTP route.
 */

if (!global._mongooseCache) {
  global._mongooseCache = { conn: null, promise: null };
}

/**
 * Connects to MongoDB Atlas and reuses the cached connection across serverless invocations.
 */
export async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI environment variable is missing.');
  }

  if (global._mongooseCache.conn) {
    return global._mongooseCache.conn;
  }

  if (!global._mongooseCache.promise) {
    global._mongooseCache.promise = mongoose
      .connect(process.env.MONGODB_URI, {
        bufferCommands: false,
      })
      .then((m) => m);
  }

  try {
    global._mongooseCache.conn = await global._mongooseCache.promise;
  } catch (err) {
    global._mongooseCache.promise = null;
    throw err;
  }

  return global._mongooseCache.conn;
}

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  isDemoTester: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const briefSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  projectTitle: { type: String, required: true },
  requestText: { type: String, default: '' },
  extractedAttachmentText: { type: String, default: '' },
  analysis: { type: Object, required: true },
  version: { type: Number, default: 1 },
  versionHistory: { type: Array, default: [] },
  updatedAt: { type: Date, default: Date.now },
});

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Brief = mongoose.models.Brief || mongoose.model('Brief', briefSchema);
