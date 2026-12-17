// app/wakakur/siswa/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../../../wakakur/wakakur.module.css';

interface Siswa {
  _id: string;
  username: string;
  email: string;
  class?: { name: string; grade: string; major: string } | null;
}

export default function WakakurSiswaPage() {
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/admin/siswa')
      .then((r) => r.json())
      .then((d) => { if (d.success) setSiswa(d.data); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = siswa.filter(s => 
    s.username.toLowerCase().includes(search.toLowerCase()) || 
    (s.class && s.class.name.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div className={styles.loading}><div className={styles.spinner}></div></div>;

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Data Siswa</h1>
      </div>

      <div className={styles.searchWrapper}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text" className={styles.searchInput}
          placeholder="Cari nama siswa atau kelas..."
          value={search} onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Kelas</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item._id}>
                <td style={{ fontWeight: 600 }}>{item.username}</td>
                <td>{item.email}</td>
                <td>
                  {item.class ? (
                    <span style={{ padding: '4px 10px', background: '#f1f5f9', borderRadius: 12, fontSize: '0.8rem', fontWeight: 600 }}>
                      {item.class.name}
                    </span>
                  ) : '-'}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={3} className={styles.emptyState}>Tidak ada data siswa</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}