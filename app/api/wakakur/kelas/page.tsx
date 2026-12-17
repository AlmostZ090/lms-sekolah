// app/wakakur/kelas/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../../../wakakur/wakakur.module.css';
interface Kelas {
  _id: string;
  name: string;
  grade: string;
  major: string;
  academicYear: string;
  homeroomTeacher?: { username: string } | null;
  students: any[];
}

export default function WakakurKelasPage() {
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/admin/kelas')
      .then((r) => r.json())
      .then((d) => { if (d.success) setKelas(d.data); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = kelas.filter(k => 
    k.name.toLowerCase().includes(search.toLowerCase()) || 
    (k.homeroomTeacher && k.homeroomTeacher.username.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div className={styles.loading}><div className={styles.spinner}></div></div>;

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Data Kelas</h1>
      </div>

      <div className={styles.searchWrapper}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text" className={styles.searchInput}
          placeholder="Cari nama kelas atau wali kelas..."
          value={search} onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Nama Kelas</th>
              <th>Wali Kelas</th>
              <th>Jumlah Siswa</th>
              <th>Tahun Ajaran</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item._id}>
                <td style={{ fontWeight: 600 }}>{item.name}</td>
                <td>{item.homeroomTeacher?.username || '-'}</td>
                <td>{item.students.length} siswa</td>
                <td>{item.academicYear}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={4} className={styles.emptyState}>Tidak ada data kelas</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}