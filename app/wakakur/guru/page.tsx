// app/wakakur/guru/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../wakakur.module.css';

interface Guru {
  _id: string;
  username: string;
  email: string;
  subject?: string;
}

export default function WakakurGuruPage() {
  const [guru, setGuru] = useState<Guru[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/admin/guru')
      .then((r) => r.json())
      .then((d) => { if (d.success) setGuru(d.data); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = guru.filter(g => 
    g.username.toLowerCase().includes(search.toLowerCase()) || 
    (g.subject && g.subject.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div className={styles.loading}><div className={styles.spinner}></div></div>;

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Data Guru</h1>
      </div>

      <div className={styles.searchWrapper}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text" className={styles.searchInput}
          placeholder="Cari nama guru atau mata pelajaran..."
          value={search} onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Mata Pelajaran</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item._id}>
                <td style={{ fontWeight: 600 }}>{item.username}</td>
                <td>{item.email}</td>
                <td>{item.subject || '-'}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={3} className={styles.emptyState}>Tidak ada data guru</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}