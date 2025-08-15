// models/Fingerprint.js
import mongoose from "mongoose";

const FingerprintSchema = new mongoose.Schema(
  {
    // visitorId: { type: String, required: true, unique: true, index: true },
    // lastSeenDate: { type: String, default: null },
    // lastSeenAt: { type: Date, default: null },
    date: { type: Date, required: true },
    fp: { type: Array, default: [] },
  },
  {
    versionKey: false,
  }
  // { strict: false } // allows arbitrary top-level keys like "2025-08-15"
);

export default mongoose.models.Fingerprint ||
  mongoose.model("Fingerprint", FingerprintSchema);
//

/** models/Fingerprint.js
import mongoose from "mongoose";

const FingerprintSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true, index: true }, // "YYYY-MM-DD"
    fp: { type: [String], default: [] }, // or Array of objects if you want
  },
  { timestamps: true }
);

export default mongoose.models.Fingerprint ||
  mongoose.model("Fingerprint", FingerprintSchema); */
