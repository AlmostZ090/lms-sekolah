import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assignment from '@/models/Assignment';
import Class from '@/models/Class';
import Submission from '@/models/Submission';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const assignments = await Assignment.find({ teacher: userId })
      .populate('class', 'name grade major')
      .sort({ createdAt: -1 });

    // Hitung jumlah submission & total siswa di kelas
    const data = await Promise.all(
      assignments.map(async (a: any) => {
        const [submissionCount, totalStudents] = await Promise.all([
          Submission.countDocuments({ assignment: a._id }),
          Class.findById(a.class).then(c => c?.students?.length || 0),
        ]);
        return {
          ...a.toObject(),
          submissionCount,
          totalStudents,
        };
      })
    );

    return NextResponse.json({ success: true, data });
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
    const { class: classId, title, description, fileUrl, fileName, deadline } = body;

    if (!classId || !title || !deadline) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap' }, { status: 400 });
    }

    const assignment = await Assignment.create({
      teacher: userId,
      class: classId,
      title,
      description,
      fileUrl: fileUrl || '',
      fileName: fileName || '',
      deadline: new Date(deadline),
    });
    return NextResponse.json({ success: true, data: assignment }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}