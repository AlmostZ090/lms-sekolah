import mongoose, { Schema, Document } from 'mongoose';

export interface IClass extends Document {
  name: string;
  grade: string;
  major: string;
  homeroomTeacher: mongoose.Types.ObjectId;
  students: mongoose.Types.ObjectId[];
  academicYear: string;
}

const ClassSchema = new Schema<IClass>({
  name: { type: String, required: true },
  grade: { type: String, required: true },
  major: { type: String, required: true },
  homeroomTeacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  students: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  academicYear: { type: String, required: true },
}, { timestamps: true });

export default mongoose.models.Class || mongoose.model<IClass>('Class', ClassSchema);