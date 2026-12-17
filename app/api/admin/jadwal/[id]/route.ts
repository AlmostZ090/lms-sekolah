// app/api/admin/jadwal/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Schedule from '@/models/Schedule';
import { getUserIdFromToken } from '@/lib/auth';
import { logHistory } from '@/lib/history';
import mongoose from 'mongoose';

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ success: false, message: 'ID jadwal tidak valid' }, { status: 400 });
    }

    const body = await request.json();
    const updated = await Schedule.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Jadwal tidak ditemukan' }, { status: 404 });
    }

    await logHistory({
      userId,
      action: 'EDIT_JADWAL',
      targetType: 'JADWAL',
      targetId: id,
      details: `Mengedit jadwal ${updated.subject} hari ${updated.day}`,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ success: false, message: 'ID jadwal tidak valid' }, { status: 400 });
    }

    const deleted = await Schedule.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Jadwal tidak ditemukan' }, { status: 404 });
    }

    await logHistory({
      userId,
      action: 'HAPUS_JADWAL',
      targetType: 'JADWAL',
      targetId: id,
      details: `Menghapus jadwal ${deleted.subject} hari ${deleted.day}`,
    });

    return NextResponse.json({ success: true, message: 'Jadwal dihapus' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}