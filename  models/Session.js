// models/Session.js
import mongoose from "mongoose";

const SessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, index: true, unique: true },
    tenant: { type: String, index: true },
    userId: { type: String, index: true },
    anonymousId: { type: String, index: true },
    meta: { type: Object, default: {} },
    startedAt: { type: Date, default: () => new Date() },
    lastEventAt: { type: Date, default: () => new Date() },
    chunks: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.Session ||
  mongoose.model("Session", SessionSchema);
