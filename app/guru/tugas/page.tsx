'use client';

import { useEffect, useState } from 'react';
import styles from '../guru-pages.module.css';

interface Kelas { _id: string; name: string; grade: string; major: string; }
interface Tugas {
  _id: string;
  class: Kelas;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  deadline: string;
  submissionCount: number;
  totalStudents: number;
}

export default function TugasGuruPage() {
  const [tugas, setTugas] = useState<Tugas[]>([]);
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ class: '', title: '', description: '', deadline: '' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailTugas, setDetailTugas] = useState<Tugas | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);

  const fetchAll = async () => {
    const [tRes, kRes] = await Promise.all([
      fetch('/api/guru/tugas'),
      fetch('/api/guru/kelas'),
    ]);
    const tData = await tRes.json();
    const kData = await kRes.json();
    if (tData.success) setTugas(tData.data);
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

      const res = await fetch('/api/guru/tugas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, ...fileData }),
      });
      const data = await res.json();
      if (data.success) {
        fetchAll();
        setShowModal(false);
        setForm({ class: '', title: '', description: '', deadline: '' });
        setFile(null);
      } else alert(data.message);
    } catch (err: any) {
      alert(err.message);
    } finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus tugas ini?')) return;
    const res = await fetch(`/api/guru/tugas/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) fetchAll();
    else alert(data.message);
  };

  const handleLihatSubmissions = async (t: Tugas) => {
    setDetailTugas(t);
    const res = await fetch(`/api/guru/tugas/${t._id}/submissions`);
    const data = await res.json();
    if (data.success) setSubmissions(data.data);
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Tugas</h1>
        <button className={styles.addButton} onClick={() => setShowModal(true)}>+ Buat Tugas</button>
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Judul</th>
              <th>Kelas</th>
              <th>Deadline</th>
              <th>Pengumpulan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {tugas.map((t) => {
              const percent = t.totalStudents > 0 ? (t.submissionCount / t.totalStudents) * 100 : 0;
              return (
                <tr key={t._id}>
                  <td>{t.title}</td>
                  <td>{t.class?.name}</td>
                  <td>{new Date(t.deadline).toLocaleString('id-ID')}</td>
                  <td>
                    <div>{t.submissionCount}/{t.totalStudents} siswa</div>
                    <div style={{ height: 6, background: '#e3e6ef', borderRadius: 4, marginTop: 6 }}>
                      <div style={{ height: '100%', width: `${percent}%`, background: '#2fae7a', borderRadius: 4 }} />
                    </div>
                  </td>
                  <td>
                    <button className={`${styles.actionButton} ${styles.actionEdit}`} onClick={() => handleLihatSubmissions(t)}>
                      Lihat
                    </button>
                    <button className={`${styles.actionButton} ${styles.actionDelete}`} onClick={() => handleDelete(t._id)}>
                      Hapus
                    </button>
                  </td>
                </tr>
              );
            })}
            {tugas.length === 0 && (
              <tr><td colSpan={5} className={styles.emptyState}>Belum ada tugas</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Buat Tugas */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Buat Tugas Baru</h2>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div>
                <label>Judul Tugas</label>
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
                <label>Deadline</label>
                <input type="datetime-local" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} required />
              </div>
              <div>
                <label>Lampiran (opsional, PDF/DOC)</label>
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

      {/* Modal Lihat Submissions */}
      {detailTugas && (
        <div className={styles.modalOverlay} onClick={() => setDetailTugas(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <h2>Pengumpulan: {detailTugas.title}</h2>
            <div style={{ marginBottom: 12, color: '#4b5468' }}>
              <strong>{submissions.length}</strong> dari <strong>{detailTugas.totalStudents}</strong> siswa sudah mengumpulkan
            </div>
            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Email</th>
                    <th>File</th>
                    <th>Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s._id}>
                      <td>{s.student?.username}</td>
                      <td>{s.student?.email}</td>
                      <td>
                        <a href={s.fileUrl} target="_blank" rel="noopener" style={{ color: '#223d69' }}>
                          {s.fileName}
                        </a>
                      </td>
                      <td>{new Date(s.createdAt).toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                  {submissions.length === 0 && (
                    <tr><td colSpan={4} className={styles.emptyState}>Belum ada yang mengumpulkan</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className={styles.modalActions}>
              <button className={styles.modalCancel} onClick={() => setDetailTugas(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}