// models/History.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IHistory extends Document {
  user: mongoose.Types.ObjectId;
  action: string;
  targetType: string;
  targetId?: mongoose.Types.ObjectId | null;
  details: string;
}

const HistorySchema = new Schema<IHistory>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: { type: Schema.Types.ObjectId, default: null },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.models.History ||
  mongoose.model<IHistory>('History', HistorySchema);