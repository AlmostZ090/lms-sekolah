// app/api/guru/kelas/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Class from '@/models/Class';
import Schedule from '@/models/Schedule';
import Assessment from '@/models/Assessment';
import Submission from '@/models/Submission';
import Material from '@/models/Material';
import { getUserIdFromToken } from '@/lib/auth';

export async function GET() {
  await connectDB();
  try {
    const userId = await getUserIdFromToken();
    if (!userId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    // Kelas dari jadwal mengajar
    const schedules = await Schedule.find({ teacher: userId }).populate({
      path: 'class',
      populate: { path: 'students', select: 'username email' },
    });

    const teachingClassMap = new Map<string, any>();
    schedules.forEach((s: any) => {
      if (s.class) teachingClassMap.set(s.class._id.toString(), s.class);
    });
    const teachingClasses = Array.from(teachingClassMap.values());

    // Wali kelas
    const homeroomClass = await Class.findOne({ homeroomTeacher: userId })
      .populate('students', 'username email')
      .lean();

    // ✅ Statistik untuk kelas wali
    let homeroomStats = null;
    if (homeroomClass) {
      const classId = homeroomClass._id;
      const [totalAssessments, totalMateri, assessments] = await Promise.all([
        Assessment.countDocuments({ class: classId }),
        Material.countDocuments({ class: classId }),
        Assessment.find({ class: classId }).select('_id maxScore').lean(),
      ]);

      const assessmentIds = assessments.map((a: any) => a._id);

      // Hitung rata-rata kelas
      const submissions = await Submission.find({
        assessment: { $in: assessmentIds },
        grade: { $ne: null },
      }).lean();

      const grades = submissions
        .map((s: any) => {
          const assess = assessments.find((a: any) => String(a._id) === String(s.assessment));
          if (!assess || !assess.maxScore) return null;
          return (s.grade / assess.maxScore) * 100;
        })
        .filter((g): g is number => g !== null);

      const classAverage =
        grades.length > 0
          ? Math.round((grades.reduce((a, b) => a + b, 0) / grades.length) * 10) / 10
          : null;

      homeroomStats = {
        totalStudents: homeroomClass.students?.length || 0,
        totalAssessments,
        totalMateri,
        classAverage,
      };
    }

    // Gabungkan semua kelas
    const allClassMap = new Map<string, any>();
    teachingClasses.forEach((c) => allClassMap.set(c._id.toString(), c));
    if (homeroomClass) allClassMap.set(homeroomClass._id.toString(), homeroomClass);

    return NextResponse.json({
      success: true,
      data: {
        teachingClasses,
        homeroomClass,
        homeroomStats, // ✅ tambahan
        allClasses: Array.from(allClassMap.values()),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}