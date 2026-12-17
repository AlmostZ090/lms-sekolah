// app/api/admin/siswa/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Class from '@/models/Class';
import bcrypt from 'bcryptjs';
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
      return NextResponse.json({ success: false, message: 'ID siswa tidak valid' }, { status: 400 });
    }

    const body = await request.json();
    const { username, email, password, role, class: classId } = body;

    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Siswa tidak ditemukan' }, { status: 404 });
    }

    const oldClassId = user.class?.toString() || null;

    if (username && username !== user.username) {
      const existing = await User.findOne({ username: username.toLowerCase() });
      if (existing) {
        return NextResponse.json({ success: false, message: 'Username sudah digunakan' }, { status: 400 });
      }
      user.username = username.toLowerCase();
    }

    if (email && email !== user.email) {
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return NextResponse.json({ success: false, message: 'Email sudah digunakan' }, { status: 400 });
      }
      user.email = email.toLowerCase();
    }

    if (role) user.role = role;
    if (password) user.password = await bcrypt.hash(password, 10);

    let newClassId: string | null = oldClassId;
    if (classId !== undefined) {
      if (classId === '' || classId === null) {
        newClassId = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(classId)) {
          return NextResponse.json({ success: false, message: 'ID kelas tidak valid' }, { status: 400 });
        }
        const kelas = await Class.findById(classId);
        if (!kelas) {
          return NextResponse.json({ success: false, message: 'Kelas tidak ditemukan' }, { status: 404 });
        }
        newClassId = classId;
      }
      user.class = newClassId ? (newClassId as any) : null;
    }

    await user.save();

    if (oldClassId !== newClassId) {
      if (oldClassId) {
        await Class.findByIdAndUpdate(oldClassId, { $pull: { students: user._id } });
      }
      if (newClassId) {
        await Class.findByIdAndUpdate(newClassId, { $addToSet: { students: user._id } });
      }
    }

    await logHistory({
      userId,
      action: 'EDIT_SISWA',
      targetType: 'USER',
      targetId: id,
      details: `Mengedit data siswa "${user.username}"`,
    });

    const userObject = user.toObject();
    const { password: _, ...userWithoutPassword } = userObject;
    return NextResponse.json({ success: true, data: userWithoutPassword });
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
      return NextResponse.json({ success: false, message: 'ID siswa tidak valid' }, { status: 400 });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Siswa tidak ditemukan' }, { status: 404 });
    }

    if (deleted.class) {
      await Class.findByIdAndUpdate(deleted.class, { $pull: { students: deleted._id } });
    }

    await logHistory({
      userId,
      action: 'HAPUS_SISWA',
      targetType: 'USER',
      targetId: id,
      details: `Menghapus siswa "${deleted.username}"`,
    });

    return NextResponse.json({ success: true, message: 'Siswa berhasil dihapus' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}