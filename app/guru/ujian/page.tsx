'use client';

import { useEffect, useState } from 'react';
import styles from '../guru-pages.module.css';

interface Kelas { _id: string; name: string; grade: string; major: string; }
interface Ujian {
  _id: string;
  class: Kelas;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  startTime: string;
  endTime: string;
}

export default function UjianGuruPage() {
  const [ujian, setUjian] = useState<Ujian[]>([]);
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ class: '', title: '', description: '', startTime: '', endTime: '' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    const [uRes, kRes] = await Promise.all([
      fetch('/api/guru/ujian'),
      fetch('/api/guru/kelas'),
    ]);
    const uData = await uRes.json();
    const kData = await kRes.json();
    if (uData.success) setUjian(uData.data);
    if (kData.success) setClasses(kData.data.teachingClasses || []);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let fileData = { fileUrl: '', fileName: '' };
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        const uRes = await fetch('/api/upload', { method: 'POST', body: fd });
        const uData = await uRes.json();
        if (!uData.success) throw new Error(uData.message);
        fileData = { fileUrl: uData.data.url, fileName: uData.data.fileName };
      }
      const res = await fetch('/api/guru/ujian', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, ...fileData }),
      });
      const data = await res.json();
      if (data.success) {
        fetchAll();
        setShowModal(false);
        setForm({ class: '', title: '', description: '', startTime: '', endTime: '' });
        setFile(null);
      } else alert(data.message);
    } catch (err: any) { alert(err.message); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus ujian ini?')) return;
    const res = await fetch(`/api/guru/ujian/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) fetchAll();
    else alert(data.message);
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Ujian</h1>
        <button className={styles.addButton} onClick={() => setShowModal(true)}>+ Buat Ujian</button>
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Judul</th>
              <th>Kelas</th>
              <th>Mulai</th>
              <th>Selesai</th>
              <th>File</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {ujian.map((u) => (
              <tr key={u._id}>
                <td>{u.title}</td>
                <td>{u.class?.name}</td>
                <td>{new Date(u.startTime).toLocaleString('id-ID')}</td>
                <td>{new Date(u.endTime).toLocaleString('id-ID')}</td>
                <td>
                  {u.fileUrl ? (
                    <a href={u.fileUrl} target="_blank" rel="noopener" style={{ color: '#223d69' }}>
                      {u.fileName}
                    </a>
                  ) : '-'}
                </td>
                <td>
                  <button className={`${styles.actionButton} ${styles.actionDelete}`} onClick={() => handleDelete(u._id)}>
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
            {ujian.length === 0 && (
              <tr><td colSpan={6} className={styles.emptyState}>Belum ada ujian</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Buat Ujian</h2>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div>
                <label>Judul Ujian</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <label>Kelas</label>
                <select value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })} required>
                  <option value="">Pilih Kelas</option>
                  {classes.map((k) => (
                    <option key={k._id} value={k._id}>{k.name} ({k.grade} {k.major})</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Deskripsi</label>
                <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label>Waktu Mulai</label>
                <input type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
              </div>
              <div>
                <label>Waktu Selesai</label>
                <input type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
              </div>
              <div>
                <label>File Soal (PDF/DOC)</label>
                <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.modalCancel} onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className={styles.modalSubmit} disabled={loading}>
                  {loading ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}