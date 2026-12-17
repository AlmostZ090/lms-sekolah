import mongoose, { Schema, Document } from 'mongoose';

export interface ISchedule extends Document {
  teacher: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  subject: string;
  day: string;
  startTime: string;
  endTime: string;
}

const ScheduleSchema = new Schema<ISchedule>({
  teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  class: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
  subject: { type: String, required: true },
  day: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
}, { timestamps: true });

export default mongoose.models.Schedule || mongoose.model<ISchedule>('Schedule', ScheduleSchema);