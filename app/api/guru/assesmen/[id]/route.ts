// app/api/guru/assesmen/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';
import mongoose from 'mongoose';

export async function DELETE(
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

    await Submission.deleteMany({ assessment: id });
    const deleted = await Assessment.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Assesmen tidak ditemukan' }, { status: 404 });
    }

    await logHistory({
      userId,
      action: 'HAPUS_ASSESMEN',
      targetType: 'ASSESMEN',
      targetId: id,
      details: `Menghapus assesmen "${deleted.title}"`,
    });

    return NextResponse.json({ success: true, message: 'Assesmen dihapus' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}