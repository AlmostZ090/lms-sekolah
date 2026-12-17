import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Exam from '@/models/Exam';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const exams = await Exam.find({ teacher: userId })
      .populate('class', 'name grade major')
      .sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: exams });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { class: classId, title, description, fileUrl, fileName, startTime, endTime } = body;

    if (!classId || !title || !startTime || !endTime) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap' }, { status: 400 });
    }

    const exam = await Exam.create({
      teacher: userId,
      class: classId,
      title,
      description,
      fileUrl: fileUrl || '',
      fileName: fileName || '',
      startTime: new Date(startTime),
      endTime: new Date(endTime),
    });
    return NextResponse.json({ success: true, data: exam }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}