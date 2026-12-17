// app/wakakur/jadwal/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../../../wakakur/wakakur.module.css';

interface Jadwal {
  _id: string;
  teacher: { username: string; subject?: string };
  class: { name: string };
  subject: string;
  day: string;
  startTime: string;
  endTime: string;
}

export default function WakakurJadwalPage() {
  const [jadwal, setJadwal] = useState<Jadwal[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/admin/jadwal')
      .then((r) => r.json())
      .then((d) => { if (d.success) setJadwal(d.data); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = jadwal.filter(j => 
    j.teacher?.username.toLowerCase().includes(search.toLowerCase()) || 
    j.class?.name.toLowerCase().includes(search.toLowerCase()) ||
    j.day.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className={styles.loading}><div className={styles.spinner}></div></div>;

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Jadwal Pelajaran</h1>
      </div>

      <div className={styles.searchWrapper}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text" className={styles.searchInput}
          placeholder="Cari guru, kelas, atau hari..."
          value={search} onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Hari</th>
              <th>Jam</th>
              <th>Kelas</th>
              <th>Mata Pelajaran</th>
              <th>Guru Pengajar</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item._id}>
                <td style={{ fontWeight: 600 }}>{item.day}</td>
                <td>{item.startTime} - {item.endTime}</td>
                <td>{item.class?.name || '-'}</td>
                <td style={{ fontWeight: 600, color: '#0284c7' }}>{item.subject}</td>
                <td>{item.teacher?.username || '-'}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} className={styles.emptyState}>Tidak ada data jadwal</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}