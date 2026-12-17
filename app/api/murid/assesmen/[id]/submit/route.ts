// app/api/murid/assesmen/[id]/submit/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import User from '@/models/User';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';
import mongoose from 'mongoose';

const TYPE_LABEL: Record<string, string> = {
  KUIS: 'Kuis',
  UJIAN: 'Ujian',
  TUGAS: 'Tugas',
  PROJECT: 'Project',
};

export async function POST(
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

    const a = await Assessment.findOne({ _id: id, class: user.class });
    if (!a) return NextResponse.json({ success: false, message: 'Assesmen tidak ditemukan' }, { status: 404 });

    const existing = await Submission.findOne({ assessment: id, student: userId });
    if (existing) {
      return NextResponse.json({ success: false, message: 'Anda sudah mengumpulkan assesmen ini' }, { status: 400 });
    }

    const body = await request.json();
    const { answers = [], fileUrl = '', fileName = '' } = body;

    let totalAutoScore = 0;
    let totalMaxScore = 0;
    let hasEssay = false;

    const processedAnswers = (a.questions || []).map((q: any) => {
      totalMaxScore += q.points || 1;
      const ans = answers.find((x: any) => String(x.questionId) === String(q._id));

      if (q.type === 'PG') {
        const selected = ans?.selectedOption;
        const isCorrect = selected !== undefined && selected !== null && selected === q.correctAnswer;
        const autoScore = isCorrect ? (q.points || 1) : 0;
        totalAutoScore += autoScore;
        return {
          questionId: q._id,
          selectedOption: selected ?? null,
          answer: '',
          autoScore,
        };
      } else {
        hasEssay = true;
        return {
          questionId: q._id,
          selectedOption: null,
          answer: ans?.answer || '',
          autoScore: 0,
        };
      }
    });

    // Nilai tetap dihitung dan disimpan di database (untuk guru/kepsek)
    const autoGrade = !hasEssay
      ? Math.round((totalAutoScore / (totalMaxScore || 1)) * a.maxScore)
      : null;

    const sub = await Submission.create({
      assessment: id,
      student: userId,
      fileUrl,
      fileName,
      answers: processedAnswers,
      grade: autoGrade,
      gradedAt: autoGrade !== null ? new Date() : null,
      gradedBy: null,
    });

    await logHistory({
      userId,
      action: 'KUMPUL_ASSESMEN',
      targetType: 'SUBMISSION',
      targetId: sub._id.toString(),
      details: `Mengumpulkan ${TYPE_LABEL[a.type] || a.type} "${a.title}"`,
    });

    // MENGUBAH PESAN RESPON (Tidak lagi menampilkan autoGrade)
    return NextResponse.json({
      success: true,
      data: sub,
      message: 'Jawaban berhasil dikumpulkan. Nilai akan diproses oleh Guru.'
    }, { status: 201 });

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}