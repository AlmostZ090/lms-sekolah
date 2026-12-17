import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Exam from '@/models/Exam';
import mongoose from 'mongoose';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connectDB();
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: 'ID tidak valid' }, { status: 400 });
    }
    const deleted = await Exam.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ success: false, message: 'Ujian tidak ditemukan' }, { status: 404 });
    return NextResponse.json({ success: true, message: 'Ujian dihapus' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}