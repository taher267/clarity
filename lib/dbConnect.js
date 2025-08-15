import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";

let cached = global.mongoose || { conn: null, promise: null };

export async function dbConnect() {
  // if (cached.conn) return cached.conn;

  // if (!cached.promise) {
  //   cached.promise = mongoose
  //     .connect(MONGODB_URI, {
  //       dbName: process.env.DB_NAME,
  //     })
  //     .then((mongoose) => {
  //       return mongoose;
  //     });
  // }

  // cached.conn = await cached.promise;
  // global.mongoose = cached;
  // return cached.conn;

  await mongoose.connect(MONGODB_URI, {
    dbName: process.env.DB_NAME,
  });
  // await mongoose.connection
  //   .collection("users")
  //   .createIndex({ email: 1 }, { unique: true });
}
