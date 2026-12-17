// app/admin/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from './dashboard.module.css';

interface Stats {
  totalSiswa: number;
  totalKelas: number;
  totalPetugas: number;
}

interface Activity {
  id: string | number;
  aktivitas: string;
  user: string;
  userRole: string;
  waktu: string;
  status: 'Selesai' | 'Pending' | 'Diproses';
}

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  GURU: 'Guru',
  MURID: 'Siswa',
  KEPSEK: 'Kepsek',
  WAKAKURI: 'Waka Kurikulum',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalSiswa: 0,
    totalKelas: 0,
    totalPetugas: 0,
  });
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const statsRes = await fetch('/api/admin/stats');
        const statsData = await statsRes.json();
        if (statsData.success) {
          setStats({
            totalSiswa: statsData.data.siswa || 0,
            totalKelas: statsData.data.kelas || 0,
            totalPetugas: (statsData.data.guru || 0) + (statsData.data.admin || 0),
          });
        }

        const activityRes = await fetch('/api/admin/history?limit=10');
        const activityData = await activityRes.json();
        if (activityData.success) {
          setActivities(
            activityData.data.map((item: any) => ({
              id: item._id,
              aktivitas: item.details || item.action,
              user: item.user?.username || 'Sistem',
              userRole: ROLE_LABEL[item.user?.role] || item.user?.role || '-',
              waktu: new Date(item.createdAt).toLocaleString('id-ID', {
                dateStyle: 'short',
                timeStyle: 'short',
              }),
              status: 'Selesai',
            }))
          );
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className={styles.dashboardContainer}>
        <div className="flex justify-center items-center h-64">
          <div className="text-gray-500">Memuat dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dashboardContainer}>
      <h1 className={styles.pageTitle}>Dashboard</h1>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Siswa</div>
          <div className={styles.statValue}>{stats.totalSiswa.toLocaleString()}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Kelas</div>
          <div className={styles.statValue}>{stats.totalKelas}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Total Petugas</div>
          <div className={styles.statValue}>{stats.totalPetugas}</div>
        </div>
      </div>

      <div className={styles.activitySection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Aktivitas Terbaru</h2>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>No</th>
                <th>Aktivitas</th>
                <th>User</th>
                <th>Waktu</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-4 text-gray-400">
                    Belum ada aktivitas
                  </td>
                </tr>
              ) : (
                activities.map((act, index) => (
                  <tr key={act.id || index}>
                    <td>{index + 1}</td>
                    <td>{act.aktivitas}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{act.user}</div>
                      <div style={{ fontSize: '0.72rem', color: '#8891a3' }}>
                        {act.userRole}
                      </div>
                    </td>
                    <td>{act.waktu}</td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          act.status === 'Selesai'
                            ? styles.statusDone
                            : act.status === 'Pending'
                            ? styles.statusPending
                            : ''
                        }`}
                      >
                        {act.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}