// models/Submission.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IAnswer {
  questionId: mongoose.Types.ObjectId;
  answer?: string;          // untuk ESSAY
  selectedOption?: number;  // untuk PG
  autoScore?: number;       // skor otomatis PG
}

export interface ISubmission extends Document {
  assessment?: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId;
  fileUrl: string;
  fileName: string;
  answers: IAnswer[];
  grade?: number;
  feedback?: string;
  gradedAt?: Date;
  gradedBy?: mongoose.Types.ObjectId;
}

const AnswerSchema = new Schema<IAnswer>(
  {
    questionId: { type: Schema.Types.ObjectId, required: true },
    answer: { type: String, default: '' },
    selectedOption: { type: Number, default: null },
    autoScore: { type: Number, default: 0 },
  },
  { _id: false }
);

const SubmissionSchema = new Schema<ISubmission>(
  {
    assessment: { type: Schema.Types.ObjectId, ref: 'Assessment', default: null },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    answers: { type: [AnswerSchema], default: [] },
    grade: { type: Number, default: null },
    feedback: { type: String, default: '' },
    gradedAt: { type: Date, default: null },
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Submission ||
  mongoose.model<ISubmission>('Submission', SubmissionSchema);