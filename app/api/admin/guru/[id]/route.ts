// app/api/admin/guru/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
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
      return NextResponse.json({ success: false, message: 'ID guru tidak valid' }, { status: 400 });
    }

    const body = await request.json();
    const { username, email, password, role, subjects } = body; // Ganti jadi subjects

    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Guru tidak ditemukan' }, { status: 404 });
    }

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
    if (subjects !== undefined) user.subjects = Array.isArray(subjects) ? subjects : []; // Update array

    await user.save();

    await logHistory({
      userId,
      action: 'EDIT_GURU',
      targetType: 'USER',
      targetId: id,
      details: `Mengedit data guru "${user.username}"`,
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
      return NextResponse.json({ success: false, message: 'ID guru tidak valid' }, { status: 400 });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Guru tidak ditemukan' }, { status: 404 });
    }

    await logHistory({
      userId,
      action: 'HAPUS_GURU',
      targetType: 'USER',
      targetId: id,
      details: `Menghapus guru "${deleted.username}"`,
    });

    return NextResponse.json({ success: true, message: 'Guru berhasil dihapus' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}