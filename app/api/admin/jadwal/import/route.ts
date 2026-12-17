// app/api/admin/jadwal/import/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Schedule from '@/models/Schedule';
import Class from '@/models/Class';
import User from '@/models/User';

export async function POST(request: Request) {
  await connectDB();
  try {
    const body = await request.json();
    const rows: any[] = body.rows || [];

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ success: false, message: 'Tidak ada data' }, { status: 400 });
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as { row: number; info: string; message: string }[],
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 1;

      try {
        const { teacherUsername, className, day, startTime, endTime } = row;

        if (!teacherUsername || !className || !day || !startTime || !endTime) {
          results.failed++;
          results.errors.push({ row: rowNum, info: teacherUsername || '-', message: 'Data tidak lengkap' });
          continue;
        }

        const teacher = await User.findOne({
          username: teacherUsername.toLowerCase(),
          role: 'GURU',
        });
        if (!teacher) {
          results.failed++;
          results.errors.push({ row: rowNum, info: teacherUsername, message: `Guru "${teacherUsername}" tidak ditemukan` });
          continue;
        }

        const kelas = await Class.findOne({ name: className });
        if (!kelas) {
          results.failed++;
          results.errors.push({ row: rowNum, info: className, message: `Kelas "${className}" tidak ditemukan` });
          continue;
        }

        // Cek bentrok
        const conflict = await Schedule.findOne({
          teacher: teacher._id,
          day,
          $or: [
            { startTime: { $lt: endTime, $gte: startTime } },
            { endTime: { $gt: startTime, $lte: endTime } },
          ],
        });
        if (conflict) {
          results.failed++;
          results.errors.push({ row: rowNum, info: `${teacherUsername} - ${day}`, message: 'Jadwal bentrok' });
          continue;
        }

        await Schedule.create({
          teacher: teacher._id,
          class: kelas._id,
          subject: teacher.subject || '-',
          day,
          startTime,
          endTime,
        });

        results.success++;
      } catch (err: any) {
        results.failed++;
        results.errors.push({ row: rowNum, info: '-', message: err.message });
      }
    }

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}