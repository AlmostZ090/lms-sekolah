// app/api/admin/kelas/bulk/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
import User from '@/models/User';
import Schedule from '@/models/Schedule';
import mongoose from 'mongoose';

export async function DELETE(request: Request) {
  await connectDB();
  try {
    const body = await request.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Tidak ada data yang dipilih' },
        { status: 400 }
      );
    }

    const validIds = ids.filter((id: string) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      return NextResponse.json(
        { success: false, message: 'ID tidak valid' },
        { status: 400 }
      );
    }

    // 1. Set class siswa jadi null (jangan hapus siswanya)
    await User.updateMany(
      { class: { $in: validIds } },
      { $set: { class: null } }
    );

    // 2. Hapus jadwal yang terkait kelas ini
    await Schedule.deleteMany({ class: { $in: validIds } });

    // 3. Hapus kelas
    const result = await Class.deleteMany({ _id: { $in: validIds } });

    return NextResponse.json({
      success: true,
      message: `${result.deletedCount} kelas berhasil dihapus. Siswa & jadwal terkait telah di-unassign.`,
      data: { deletedCount: result.deletedCount },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}