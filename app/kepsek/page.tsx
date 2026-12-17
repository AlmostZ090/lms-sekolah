// app/kepsek/page.tsx
'use client';
import { useEffect, useState } from 'react';
import styles from './kepsek.module.css';

export default function KepsekDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/kepsek/stats')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setStats(data.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className={styles.loading}>Memuat data pemantauan...</div>;

  return (
    <div>
      <h1 className={styles.pageTitle}>Dashboard Pemantauan</h1>
      
      {/* Welcome Card yang keren */}
      <div className={styles.welcomeCard}>
        <h1>Selamat Datang, Bapak/Ibu Kepala Sekolah</h1>
        <p>Pantau aktivitas pembelajaran dan rekapitulasi data akademik secara real-time.</p>
      </div>

      <h2 className={styles.sectionTitle}>Ringkasan Data Sekolah</h2>
      
      {/* Grid Statistik */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Guru</div>
          <div className={styles.statValue}>{stats?.totalGuru || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Murid</div>
          <div className={styles.statValue}>{stats?.totalMurid || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Kelas</div>
          <div className={styles.statValue}>{stats?.totalKelas || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Materi Diunggah</div>
          <div className={styles.statValue}>{stats?.totalMateri || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Tugas & Ujian</div>
          <div className={styles.statValue}>{stats?.totalTugas || 0}</div>
        </div>
      </div>
    </div>
  );
}