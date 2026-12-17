// app/api/guru/materi/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Material from '@/models/Material';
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

    const deleted = await Material.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Materi tidak ditemukan' }, { status: 404 });
    }

    await logHistory({
      userId,
      action: 'HAPUS_MATERI',
      targetType: 'MATERI',
      targetId: id,
      details: `Menghapus materi "${deleted.title}"`,
    });

    return NextResponse.json({ success: true, message: 'Materi dihapus' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}