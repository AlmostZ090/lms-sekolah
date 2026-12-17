import mongoose, { Schema, Document } from 'mongoose';

export interface IAssignment extends Document {
  teacher: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  deadline: Date;
}

const AssignmentSchema = new Schema<IAssignment>({
  teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  class: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  fileUrl: { type: String, default: '' },
  fileName: { type: String, default: '' },
  deadline: { type: Date, required: true },
}, { timestamps: true });

export default mongoose.models.Assignment || mongoose.model<IAssignment>('Assignment', AssignmentSchema);