import mongoose, { Schema, Document } from 'mongoose';

export interface IExam extends Document {
  teacher: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  startTime: Date;
  endTime: Date;
}

const ExamSchema = new Schema<IExam>({
  teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  class: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  fileUrl: { type: String, default: '' },
  fileName: { type: String, default: '' },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
}, { timestamps: true });

export default mongoose.models.Exam || mongoose.model<IExam>('Exam', ExamSchema);