
import mongoose from "mongoose";

// Database connection cache type
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Store connection globally
const globalWithMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cached: MongooseCache =
  globalWithMongoose.mongooseCache ?? {
    conn: null,
    promise: null,
  };

globalWithMongoose.mongooseCache = cached;

// Connect MongoDB with Next.js
export async function connectDB() {
  const MONGODB_URI = process.env.MONGODB_URI;

  // Check environment variable
  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is missing in .env.local"
    );
  }

  // Reuse existing connection
  if (
    cached.conn &&
    mongoose.connection.readyState === 1
  ) {
    return cached.conn;
  }

  // Create connection
  if (
    !cached.promise ||
    mongoose.connection.readyState === 0
  ) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      dbName: "reviewai",
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    cached.conn = await cached.promise;

    console.log("MongoDB connected successfully");

    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;

    console.error("MongoDB connection failed");

    throw error;
  }
}
