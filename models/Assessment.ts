// models/Assessment.ts
import mongoose, { Schema, Document } from 'mongoose';

export type AssessmentType = 'KUIS' | 'UJIAN' | 'TUGAS' | 'PROJECT';
export type QuestionType = 'PG' | 'ESSAY';

export interface IQuestion {
  _id?: mongoose.Types.ObjectId;
  type: QuestionType;
  question: string;
  options?: string[];       // untuk PG
  correctAnswer?: number;   // index opsi yang benar (untuk PG)
  points: number;
}

export interface IAssessment extends Document {
  teacher: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  type: AssessmentType;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  deadline?: Date;
  startTime?: Date;
  endTime?: Date;
  maxScore: number;
  questions: IQuestion[];
}

const QuestionSchema = new Schema<IQuestion>(
  {
    type: { type: String, enum: ['PG', 'ESSAY'], required: true },
    question: { type: String, required: true },
    options: { type: [String], default: [] },
    correctAnswer: { type: Number, default: null },
    points: { type: Number, default: 1, min: 1 },
  },
  { _id: true }
);

const AssessmentSchema = new Schema<IAssessment>(
  {
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    class: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    type: {
      type: String,
      enum: ['KUIS', 'UJIAN', 'TUGAS', 'PROJECT'],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    deadline: { type: Date, default: null },
    startTime: { type: Date, default: null },
    endTime: { type: Date, default: null },
    maxScore: { type: Number, default: 100 },
    questions: { type: [QuestionSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Assessment ||
  mongoose.model<IAssessment>('Assessment', AssessmentSchema);