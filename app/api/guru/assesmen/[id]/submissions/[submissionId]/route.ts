// app/api/guru/assesmen/[id]/submissions/[submissionId]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Submission from '@/models/Submission';
import Assessment from '@/models/Assessment';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';
import mongoose from 'mongoose';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; submissionId: string }> }
) {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const { id, submissionId } = await params;
    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      return NextResponse.json({ success: false, message: 'ID tidak valid' }, { status: 400 });
    }

    const { grade, feedback } = await request.json();
    if (grade === undefined || grade === null || isNaN(Number(grade))) {
      return NextResponse.json({ success: false, message: 'Nilai wajib diisi' }, { status: 400 });
    }

    const updated = await Submission.findByIdAndUpdate(
      submissionId,
      {
        grade: Number(grade),
        feedback: feedback || '',
        gradedAt: new Date(),
        gradedBy: userId,
      },
      { new: true }
    ).populate('student', 'username email');

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Submission tidak ditemukan' }, { status: 404 });
    }

    const assessment = await Assessment.findById(id).select('title');
    await logHistory({
      userId,
      action: 'BERI_NILAI',
      targetType: 'SUBMISSION',
      targetId: submissionId,
      details: `Memberi nilai ${grade} untuk ${(updated.student as any)?.username || 'siswa'} pada assesmen "${assessment?.title || '-'}"`,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}