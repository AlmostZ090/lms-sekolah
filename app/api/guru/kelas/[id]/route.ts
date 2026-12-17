// app/api/guru/kelas/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
import User from '@/models/User';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import Material from '@/models/Material';
import { getUserIdFromToken } from '@/lib/auth';
import mongoose from 'mongoose';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: 'ID kelas tidak valid' }, { status: 400 });
    }

    // Ambil kelas + siswa
    const kelas = await Class.findById(id)
      .populate('homeroomTeacher', 'username email subject')
      .populate('students', 'username email')
      .lean();

    if (!kelas) {
      return NextResponse.json({ success: false, message: 'Kelas tidak ditemukan' }, { status: 404 });
    }

    const students = (kelas as any).students || [];
    const studentIds = students.map((s: any) => s._id);

    // Ambil semua assesmen untuk kelas ini
    const assessments = await Assessment.find({ class: id }).lean();
    const assessmentIds = assessments.map((a: any) => a._id);

    // Map tipe assesmen
    const assessmentMap = new Map<string, any>();
    assessments.forEach((a: any) => assessmentMap.set(String(a._id), a));

    // Ambil semua submission untuk kelas ini
    const submissions = await Submission.find({
      assessment: { $in: assessmentIds },
      student: { $in: studentIds },
    }).lean();

    // Ambil jumlah materi
    const totalMateri = await Material.countDocuments({ class: id });

    // Kelompokkan submission per siswa
    const submissionsByStudent = new Map<string, any[]>();
    submissions.forEach((s: any) => {
      const sid = String(s.student);
      if (!submissionsByStudent.has(sid)) submissionsByStudent.set(sid, []);
      submissionsByStudent.get(sid)!.push(s);
    });

    // Hitung statistik per siswa
    const studentStats = students.map((s: any) => {
      const sid = String(s._id);
      const mySubs = submissionsByStudent.get(sid) || [];

      const byType: Record<string, { grades: number[]; total: number; done: number }> = {
        TUGAS: { grades: [], total: 0, done: 0 },
        KUIS: { grades: [], total: 0, done: 0 },
        UJIAN: { grades: [], total: 0, done: 0 },
        PROJECT: { grades: [], total: 0, done: 0 },
      };

      // Hitung total per tipe untuk kelas ini
      assessments.forEach((a: any) => {
        if (byType[a.type]) byType[a.type].total += 1;
      });

      let totalGrades: number[] = [];
      let onTimeCount = 0;
      let onTimeTotal = 0;
      let gradedCount = 0;

      mySubs.forEach((sub: any) => {
        const assess = assessmentMap.get(String(sub.assessment));
        if (!assess) return;

        const type = assess.type;
        if (byType[type]) byType[type].done += 1;

        if (sub.grade !== null && sub.grade !== undefined) {
          const normalized = assess.maxScore
            ? (sub.grade / assess.maxScore) * 100
            : sub.grade;
          totalGrades.push(normalized);
          if (byType[type]) byType[type].grades.push(normalized);
          gradedCount++;
        }

        // Cek ketepatan waktu
        const deadline = assess.deadline || assess.endTime;
        if (deadline) {
          onTimeTotal++;
          if (new Date(sub.createdAt) <= new Date(deadline)) {
            onTimeCount++;
          }
        }
      });

      const avg = (arr: number[]) =>
        arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;

      return {
        _id: sid,
        username: s.username,
        email: s.email,
        // Statistik umum
        totalAssessments: assessmentIds.length,
        submittedCount: mySubs.length,
        gradedCount,
        average: avg(totalGrades),
        // Ketepatan waktu
        onTimeCount,
        onTimeTotal,
        onTimePercent: onTimeTotal > 0 ? Math.round((onTimeCount / onTimeTotal) * 100) : null,
        // Per tipe
        tugas: {
          total: byType.TUGAS.total,
          done: byType.TUGAS.done,
          average: avg(byType.TUGAS.grades),
        },
        kuis: {
          total: byType.KUIS.total,
          done: byType.KUIS.done,
          average: avg(byType.KUIS.grades),
        },
        ujian: {
          total: byType.UJIAN.total,
          done: byType.UJIAN.done,
          average: avg(byType.UJIAN.grades),
        },
        project: {
          total: byType.PROJECT.total,
          done: byType.PROJECT.done,
          average: avg(byType.PROJECT.grades),
        },
      };
    });

    // Statistik kelas keseluruhan
    const allAverages = studentStats
      .filter((s: any) => s.average !== null)
      .map((s: any) => s.average);
    const classAverage =
      allAverages.length > 0
        ? Math.round((allAverages.reduce((a: number, b: number) => a + b, 0) / allAverages.length) * 10) / 10
        : null;

    const totalSubmissions = submissions.length;
    const totalPossibleSubmissions = studentIds.length * assessmentIds.length;

    return NextResponse.json({
      success: true,
      data: {
        class: {
          _id: kelas._id,
          name: kelas.name,
          grade: kelas.grade,
          major: kelas.major,
          academicYear: kelas.academicYear,
          homeroomTeacher: (kelas as any).homeroomTeacher,
        },
        summary: {
          totalStudents: students.length,
          totalAssessments: assessmentIds.length,
          totalMateri,
          classAverage,
          totalSubmissions,
          totalPossibleSubmissions,
          completionRate:
            totalPossibleSubmissions > 0
              ? Math.round((totalSubmissions / totalPossibleSubmissions) * 100)
              : 0,
        },
        students: studentStats.sort((a: any, b: any) =>
          a.username.localeCompare(b.username)
        ),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}