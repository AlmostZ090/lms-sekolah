import mongoose, { Schema, Document } from 'mongoose';

export interface IMaterial extends Document {
  teacher: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
}

const MaterialSchema = new Schema<IMaterial>({
  teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  class: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  fileUrl: { type: String, required: true },
  fileName: { type: String, required: true },
  fileType: { type: String, required: true },
}, { timestamps: true });

export default mongoose.models.Material || mongoose.model<IMaterial>('Material', MaterialSchema);