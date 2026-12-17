'use client';

import { useEffect, useState } from 'react';
import styles from '../admin-pages.module.css'; // pakai shared CSS

interface HistoryItem {
  _id: string;
  user: { name: string; email: string; role: string };
  action: string;
  targetType: string;
  details: string;
  createdAt: string;
}

export default function HistoryPage() {
  const [histories, setHistories] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/admin/history?limit=20');
        const data = await res.json();
        if (data.success) setHistories(data.data);
      } catch (error) {
        console.error('Error fetching history:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) {
    return <div className="p-6 text-gray-500">Memuat history...</div>;
  }

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>History Aktivitas</h1>
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Aksi</th>
              <th>Target</th>
              <th>Detail</th>
              <th>Waktu</th>
            </tr>
          </thead>
          <tbody>
            {histories.length === 0 ? (
              <tr>
                <td colSpan={5} className={styles.emptyState}>
                  Belum ada aktivitas tercatat
                </td>
              </tr>
            ) : (
              histories.map((item) => (
                <tr key={item._id}>
                  <td>{item.user?.name || 'Sistem'}</td>
                  <td>{item.action}</td>
                  <td>{item.targetType}</td>
                  <td>{item.details || '-'}</td>
                  <td>{new Date(item.createdAt).toLocaleString('id-ID')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}