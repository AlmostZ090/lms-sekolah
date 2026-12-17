// app/api/admin/kelas/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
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
      return NextResponse.json({ success: false, message: 'ID kelas tidak valid' }, { status: 400 });
    }

    const body = await request.json();
    const oldClass = await Class.findById(id);
    if (!oldClass) {
      return NextResponse.json({ success: false, message: 'Kelas tidak ditemukan' }, { status: 404 });
    }

    const updated = await Class.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Kelas tidak ditemukan' }, { status: 404 });
    }

    await logHistory({
      userId,
      action: 'EDIT_KELAS',
      targetType: 'KELAS',
      targetId: id,
      details: `Mengedit kelas ${oldClass.name} → ${updated.name}`,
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
      return NextResponse.json({ success: false, message: 'ID kelas tidak valid' }, { status: 400 });
    }

    const deleted = await Class.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Kelas tidak ditemukan' }, { status: 404 });
    }

    await logHistory({
      userId,
      action: 'HAPUS_KELAS',
      targetType: 'KELAS',
      targetId: id,
      details: `Menghapus kelas ${deleted.name}`,
    });

    return NextResponse.json({ success: true, message: 'Kelas dihapus' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}