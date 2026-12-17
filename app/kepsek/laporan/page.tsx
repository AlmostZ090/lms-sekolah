// app/kepsek/laporan/page.tsx
'use client';
import { useState, useEffect } from 'react';
import styles from '../kepsek.module.css';
import pageStyles from '../kepsek-pages.module.css';

export default function LaporanPage() {
  const [downloading, setDownloading] = useState(false);
  const [classStats, setClassStats] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    fetch('/api/kepsek/stats/kelas')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setClassStats(data.data);
        setLoadingStats(false);
      })
      .catch(() => setLoadingStats(false));
  }, []);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const response = await fetch('/api/kepsek/laporan');
      if (!response.ok) throw new Error('Gagal mengunduh laporan');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_Akademik_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      alert('Terjadi kesalahan saat mengunduh laporan');
    } finally {
      setDownloading(false);
    }
  };

  const getScoreClass = (score: number) => {
    if (score >= 80) return pageStyles.scoreHigh;
    if (score >= 60) return pageStyles.scoreMid;
    return pageStyles.scoreLow;
  };

  return (
    <div>
      <div className={pageStyles.pageHeader}>
        <h1>Laporan & Statistik Akademik</h1>
      </div>

      <div className={pageStyles.reportCard}>
        <h2>Rekapitulasi Data Nilai</h2>
        <p>
          Unduh laporan rekapitulasi nilai akademik seluruh siswa dalam format CSV. 
          File ini dapat dibuka menggunakan Microsoft Excel atau Google Sheets untuk keperluan evaluasi.
        </p>
        <button 
          onClick={handleDownload} 
          disabled={downloading}
          className={pageStyles.downloadBtn}
        >
          {downloading ? 'Mengunduh Data...' : '📥 Download Laporan (CSV)'}
        </button>
      </div>

      <h2 className={styles.sectionTitle}>Peringkat Rata-rata Nilai Per Kelas</h2>
      
      {loadingStats ? (
        <div className={styles.loading}>Menghitung rata-rata kelas...</div>
      ) : classStats.length === 0 ? (
        <div className={pageStyles.reportCard}>
          <p>Belum ada data nilai/asesmen yang masuk. (Pastikan guru sudah memberikan nilai pada siswa).</p>
        </div>
      ) : (
        <div className={pageStyles.tableWrapper}>
          <table>
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Nama Kelas</th>
                <th>Jumlah Siswa Dinilai</th>
                <th>Total Data Nilai</th>
                <th>Rata-rata Nilai</th>
              </tr>
            </thead>
            <tbody>
              {classStats.map((kelas, index) => (
                <tr key={kelas._id}>
                  <td>
                    <span className={pageStyles.rank}>#{index + 1}</span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{kelas.className}</td>
                  <td>{kelas.studentCount} Siswa</td>
                  <td>{kelas.totalAssessments} Nilai</td>
                  <td>
                    <span className={`${pageStyles.scoreBadge} ${getScoreClass(kelas.averageScore)}`}>
                      {kelas.averageScore}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}