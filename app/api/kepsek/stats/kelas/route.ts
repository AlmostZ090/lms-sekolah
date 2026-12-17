// app/api/kepsek/stats/kelas/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Submission from '@/models/Submission';
import Assessment from '@/models/Assessment'; // Di-import agar model terdaftar di Mongoose
import Class from '@/models/Class'; // Di-import agar model terdaftar di Mongoose

export async function GET() {
  try {
    await connectDB();

    const classAverages = await Submission.aggregate([
      // 1. Hanya ambil submission yang sudah dinilai (grade tidak null)
      { 
        $match: { grade: { $ne: null } } 
      },
      // 2. Join ke Assessment untuk mendapatkan ID Kelas
      {
        $lookup: {
          from: 'assessments', // Nama collection di MongoDB
          localField: 'assessment',
          foreignField: '_id',
          as: 'assessmentData'
        }
      },
      { $unwind: '$assessmentData' },
      // 3. Join ke Class untuk mendapatkan Nama Kelas
      {
        $lookup: {
          from: 'classes', // Nama collection di MongoDB
          localField: 'assessmentData.class',
          foreignField: '_id',
          as: 'classData'
        }
      },
      { $unwind: '$classData' },
      // 4. Kelompokkan berdasarkan ID Kelas dan hitung rata-ratanya
      {
        $group: {
          _id: '$classData._id',
          className: { $first: '$classData.name' }, // Ambil nama kelas
          averageScore: { $avg: '$grade' },         // Hitung rata-rata nilai
          totalAssessments: { $sum: 1 },            // Hitung total tugas/ujian yang sudah dinilai
          students: { $addToSet: '$student' }       // Kumpulkan ID siswa unik
        }
      },
      // 5. Rapikan format output
      {
        $project: {
          _id: 1,
          className: 1,
          averageScore: { $round: ['$averageScore', 1] }, // Bulatkan 1 angka di belakang koma
          studentCount: { $size: '$students' },           // Hitung jumlah siswa unik
          totalAssessments: 1
        }
      },
      // 6. Urutkan dari nilai rata-rata tertinggi
      { 
        $sort: { averageScore: -1 } 
      }
    ]);

    return NextResponse.json({
      success: true,
      data: classAverages,
    });
  } catch (error) {
    console.error('Error fetching class stats:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data statistik kelas' },
      { status: 500 }
    );
  }
}