'use client';

import { useEffect, useState } from 'react';
import styles from '../guru-pages.module.css';

interface Kelas { _id: string; name: string; grade: string; major: string; }
interface Material {
  _id: string;
  class: Kelas;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  createdAt: string;
}

export default function MateriGuruPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ class: '', title: '', description: '' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    const [mRes, kRes] = await Promise.all([
      fetch('/api/guru/materi'),
      fetch('/api/guru/kelas'),
    ]);
    const mData = await mRes.json();
    const kData = await kRes.json();
    if (mData.success) setMaterials(mData.data);
    if (kData.success) setClasses(kData.data.teachingClasses || []);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return alert('Pilih file materi');
    setLoading(true);
    try {
      // Upload file
      const fd = new FormData();
      fd.append('file', file);
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadData.success) throw new Error(uploadData.message);

      // Simpan materi
      const res = await fetch('/api/guru/materi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          fileUrl: uploadData.data.url,
          fileName: uploadData.data.fileName,
          fileType: uploadData.data.fileType,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchAll();
        setShowModal(false);
        setForm({ class: '', title: '', description: '' });
        setFile(null);
      } else alert(data.message);
    } catch (err: any) {
      alert(err.message);
    } finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus materi ini?')) return;
    const res = await fetch(`/api/guru/materi/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) fetchAll();
    else alert(data.message);
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Materi Pembelajaran</h1>
        <button className={styles.addButton} onClick={() => setShowModal(true)}>
          + Upload Materi
        </button>
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Judul</th>
              <th>Kelas</th>
              <th>File</th>
              <th>Tanggal</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {materials.map((m) => (
              <tr key={m._id}>
                <td>{m.title}</td>
                <td>{m.class?.name} ({m.class?.grade} {m.class?.major})</td>
                <td>
                  <a href={m.fileUrl} target="_blank" rel="noopener" style={{ color: '#223d69' }}>
                    {m.fileName}
                  </a>
                </td>
                <td>{new Date(m.createdAt).toLocaleDateString('id-ID')}</td>
                <td>
                  <button
                    className={`${styles.actionButton} ${styles.actionDelete}`}
                    onClick={() => handleDelete(m._id)}
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
            {materials.length === 0 && (
              <tr><td colSpan={5} className={styles.emptyState}>Belum ada materi</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Upload Materi</h2>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div>
                <label>Judul Materi</label>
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
                <label>File (PDF/DOC)</label>
                <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} required />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.modalCancel} onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className={styles.modalSubmit} disabled={loading}>
                  {loading ? 'Mengunggah...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}