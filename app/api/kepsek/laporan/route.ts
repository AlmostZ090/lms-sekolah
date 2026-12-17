import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Assessment from '@/models/Assessment'; 
// 1. Ubah import menjadi generateCSV
import { generateCSV } from '@/lib/csv'; 

export async function GET() {
  try {
    await connectDB();

    // Mengambil data akademik (sesuaikan dengan modelmu)
    const dataAkademik = await Assessment.find()
      .populate('studentId', 'name email')
      .populate('classId', 'name')
      .lean();

    // Format data untuk CSV (Key harus sama dengan Headers nanti)
    const formattedData = dataAkademik.map((item: any) => ({
      Nama_Murid: item.studentId?.name || '-',
      Email_Murid: item.studentId?.email || '-',
      Kelas: item.classId?.name || '-',
      Mata_Pelajaran: item.subject || '-',
      Nilai: item.score || 0,
      Tanggal: new Date(item.createdAt).toLocaleDateString('id-ID'),
    }));

    // 2. Definisikan headers sesuai dengan key di formattedData
    const headers = [
      'Nama_Murid', 
      'Email_Murid', 
      'Kelas', 
      'Mata_Pelajaran', 
      'Nilai', 
      'Tanggal'
    ];

    // 3. Panggil generateCSV dengan data dan headers
    const csv = generateCSV(formattedData, headers);

    // Return response sebagai file download
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="Laporan_Akademik_${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: 'Gagal membuat laporan' }, { status: 500 });
  }
}