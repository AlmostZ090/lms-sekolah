// app/api/admin/guru/bulk/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Class from '@/models/Class';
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

    // 1. Hapus referensi guru sebagai wali kelas
    // (set homeroomTeacher jadi null, jangan hapus kelasnya)
    await Class.updateMany(
      { homeroomTeacher: { $in: validIds } },
      { $set: { homeroomTeacher: null } }
    );

    // 2. Hapus jadwal mengajar guru ini
    await Schedule.deleteMany({ teacher: { $in: validIds } });

    // 3. Hapus user guru
    const result = await User.deleteMany({ _id: { $in: validIds }, role: 'GURU' });

    return NextResponse.json({
      success: true,
      message: `${result.deletedCount} guru berhasil dihapus`,
      data: { deletedCount: result.deletedCount },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}