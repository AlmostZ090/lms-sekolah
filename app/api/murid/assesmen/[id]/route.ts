// app/api/murid/assesmen/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import User from '@/models/User';
import { getUserIdFromToken } from '@/lib/auth';
import mongoose from 'mongoose';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: 'ID tidak valid' }, { status: 400 });
    }

    const user = await User.findById(userId);
    if (!user?.class) return NextResponse.json({ success: false, message: 'Anda belum punya kelas' }, { status: 400 });

    const a = await Assessment.findOne({ _id: id, class: user.class })
      .populate('teacher', 'username subject')
      .populate('class', 'name grade major');

    if (!a) return NextResponse.json({ success: false, message: 'Assesmen tidak ditemukan' }, { status: 404 });

    const submission = await Submission.findOne({ assessment: id, student: userId });

    // Sembunyikan correctAnswer
    const safeQuestions = (a.questions || []).map((q: any) => ({
      _id: q._id,
      type: q.type,
      question: q.question,
      options: q.options,
      points: q.points,
    }));

    return NextResponse.json({
      success: true,
      data: {
        ...a.toObject(),
        questions: safeQuestions,
        submission: submission || null,
        hasSubmitted: !!submission,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}