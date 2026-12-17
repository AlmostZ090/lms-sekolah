// app/api/admin/siswa/bulk/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Class from '@/models/Class';
import mongoose from 'mongoose';

// DELETE: hapus banyak siswa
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

    // Filter ID yang valid
    const validIds = ids.filter((id: string) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      return NextResponse.json(
        { success: false, message: 'ID tidak valid' },
        { status: 400 }
      );
    }

    // Hapus referensi siswa dari semua Class.students
    await Class.updateMany(
      { students: { $in: validIds } },
      { $pull: { students: { $in: validIds } } }
    );

    // Hapus user
    const result = await User.deleteMany({ _id: { $in: validIds } });

    return NextResponse.json({
      success: true,
      message: `${result.deletedCount} siswa berhasil dihapus`,
      data: { deletedCount: result.deletedCount },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// PUT: update massal (misal pindah kelas)
export async function PUT(request: Request) {
  await connectDB();
  try {
    const body = await request.json();
    const { ids, update } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Tidak ada data yang dipilih' },
        { status: 400 }
      );
    }

    if (!update || typeof update !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Tidak ada perubahan yang ditentukan' },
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

    // Handle khusus kalau update.class (pindah kelas)
    if ('class' in update) {
      const newClassId = update.class;

      // Validasi kelas baru
      if (newClassId) {
        if (!mongoose.Types.ObjectId.isValid(newClassId)) {
          return NextResponse.json(
            { success: false, message: 'ID kelas tidak valid' },
            { status: 400 }
          );
        }
        const kelas = await Class.findById(newClassId);
        if (!kelas) {
          return NextResponse.json(
            { success: false, message: 'Kelas tidak ditemukan' },
            { status: 404 }
          );
        }
      }

      // Cari kelas lama siswa-siswa ini
      const students = await User.find({ _id: { $in: validIds } }).select('class');
      const oldClassIds = [
        ...new Set(
          students
            .map((s) => s.class?.toString())
            .filter((c): c is string => Boolean(c))
        ),
      ];

      // Hapus dari semua kelas lama
      for (const oldClassId of oldClassIds) {
        await Class.findByIdAndUpdate(oldClassId, {
          $pull: { students: { $in: validIds } },
        });
      }

      // Update user.class
      await User.updateMany(
        { _id: { $in: validIds } },
        { $set: { class: newClassId || null } }
      );

      // Tambah ke kelas baru
      if (newClassId) {
        await Class.findByIdAndUpdate(newClassId, {
          $addToSet: { students: { $each: validIds } },
        });
      }
    } else {
      // Update biasa (field lain)
      await User.updateMany({ _id: { $in: validIds } }, { $set: update });
    }

    return NextResponse.json({
      success: true,
      message: `${validIds.length} data berhasil diperbarui`,
      data: { updatedCount: validIds.length },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}