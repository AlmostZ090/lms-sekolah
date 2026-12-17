// models/User.ts
import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  role: "ADMIN" | "GURU" | "MURID" | "WAKAKURI" | "KEPSEK";
  class?: mongoose.Types.ObjectId;
  subjects?: string[]; // ← Diubah menjadi array (bisa lebih dari 1 mapel)
}

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["ADMIN", "GURU", "MURID", "WAKAKURI", "KEPSEK"],
      default: "MURID",
    },
    class: {
      type: Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
    subjects: {
      type: [String], // Tipe Array berisi String
      default: [],
    },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
export default User;