// app/wakakur/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from './wakakur.module.css';

interface Stats {
  totalGuru: number;
  totalSiswa: number;
  totalKelas: number;
  totalJadwal: number;
  totalAssesmen: number;
}

export default function WakakurDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/wakakur/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setStats(d.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className={styles.loading}><div className={styles.spinner}></div></div>;

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Dashboard Kurikulum</h1>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Guru</div>
          <div className={styles.statValue}>{stats?.totalGuru || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Siswa</div>
          <div className={styles.statValue}>{stats?.totalSiswa || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Kelas</div>
          <div className={styles.statValue}>{stats?.totalKelas || 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Jadwal</div>
          <div className={styles.statValue}>{stats?.totalJadwal || 0}</div>
        </div>
      </div> 
    </div>
  );
}