// app/api/murid/assesmen/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment';
import User from '@/models/User';
import Submission from '@/models/Submission';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const user = await User.findById(userId);
    if (!user?.class) return NextResponse.json({ success: true, data: [] });

    const list = await Assessment.find({ class: user.class })
      .populate('teacher', 'username subject')
      .populate('class', 'name grade major')
      .sort({ createdAt: -1 });

    const data = await Promise.all(
      list.map(async (a: any) => {
        const submission = await Submission.findOne({
          assessment: a._id,
          student: userId,
        }).select('grade feedback fileUrl fileName answers createdAt');

        // Jangan kirim correctAnswer ke siswa
        const safeQuestions = (a.questions || []).map((q: any) => ({
          _id: q._id,
          type: q.type,
          question: q.question,
          options: q.options,
          points: q.points,
        }));

        return {
          ...a.toObject(),
          questions: safeQuestions,
          submission: submission || null,
          hasSubmitted: !!submission,
        };
      })
    );

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}