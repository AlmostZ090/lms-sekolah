// app/admin/guru/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../admin-pages.module.css';
import ImportModal from '../_components/ImportModal';
import { generateCSV, downloadCSV } from '@/lib/csv';

interface Guru {
  _id: string;
  username: string;
  email: string;
  role: string;
  subjects?: string[];
}

// Daftar Mata Pelajaran (Bisa kamu tambah/kurangi sesuai kebutuhan sekolah)
const SUBJECTS_LIST = [
  'Matematika',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Fisika',
  'Kimia',
  'Biologi',
  'Sejarah',
  'Geografi',
  'Ekonomi',
  'Sosiologi',
  'PPKn',
  'PJOK',
  'Seni Budaya',
  'Informatika',
  'Prakarya & Kewirausahaan',
  'Bahasa Jepang',
  'Bahasa Mandarin',
  'Pendidikan Agama',
];

export default function GuruPage() {
  const [guru, setGuru] = useState<Guru[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  // Ubah form state subjects menjadi array
  const [form, setForm] = useState({ username: '', email: '', password: '', subjects: [] as string[] });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  const fetchGuru = async () => {
    try {
      const res = await fetch('/api/admin/guru');
      const data = await res.json();
      if (data.success) setGuru(data.data);
    } catch (err) {
      console.error('Error fetching guru:', err);
    }
  };

  useEffect(() => {
    fetchGuru();
  }, []);

  const filteredGuru = guru.filter((item) => {
    const k = search.toLowerCase();
    return (
      item.username.toLowerCase().includes(k) ||
      item.email.toLowerCase().includes(k) ||
      (item.subjects && item.subjects.some((s) => s.toLowerCase().includes(k)))
    );
  });

  // ===== CHECKBOX & BULK ACTIONS =====
  const toggleSelect = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const allIds = filteredGuru.map((g) => g._id);
    const allSelected = allIds.every((id) => selected.includes(id));
    if (allSelected) {
      setSelected((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelected((prev) => [...new Set([...prev, ...allIds])]);
    }
  };

  const clearSelection = () => setSelected([]);

  const allFilteredSelected =
    filteredGuru.length > 0 && filteredGuru.every((g) => selected.includes(g._id));

  const handleBulkDelete = async () => {
    if (selected.length === 0) return;
    if (
      !confirm(
        `Yakin hapus ${selected.length} guru terpilih?\n\nCatatan:\n• Jadwal mengajar guru ini akan dihapus\n• Jika guru ini wali kelas, status wali kelas akan dikosongkan`
      )
    )
      return;

    setBulkLoading(true);
    try {
      const res = await fetch('/api/admin/guru/bulk', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selected }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setSelected([]);
        fetchGuru();
      } else {
        alert(data.message);
      }
    } catch {
      alert('Terjadi kesalahan');
    } finally {
      setBulkLoading(false);
    }
  };

  // ===== FORM SUBMIT (TAMBAH / EDIT) =====
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `/api/admin/guru/${editingId}` : '/api/admin/guru';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        fetchGuru();
        setShowModal(false);
        setEditingId(null);
        setForm({ username: '', email: '', password: '', subjects: [] });
      } else {
        alert(data.message || 'Gagal menyimpan data');
      }
    } catch (error) {
      console.error('Submit error:', error);
      alert('Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    if (!confirm('Yakin hapus guru ini?')) return;
    try {
      const res = await fetch(`/api/admin/guru/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchGuru();
        setSelected((prev) => prev.filter((x) => x !== id));
      } else {
        alert(data.message || 'Gagal menghapus');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Terjadi kesalahan');
    }
  };

  const handleEdit = (item: Guru) => {
    if (!item._id) return;
    setEditingId(item._id);
    setForm({
      username: item.username,
      email: item.email,
      password: '',
      subjects: item.subjects || [],
    });
    setShowModal(true);
  };

  // Toggle pilihan mapel di form
  const handleSubjectToggle = (subject: string) => {
    setForm((prev) => {
      const isSelected = prev.subjects.includes(subject);
      return {
        ...prev,
        subjects: isSelected
          ? prev.subjects.filter((s) => s !== subject)
          : [...prev.subjects, subject],
      };
    });
  };

  const handleExport = () => {
    const data = guru.map((g) => ({
      username: g.username,
      email: g.email,
      // Gabungkan array jadi string dipisah koma untuk CSV
      subjects: g.subjects?.join(', ') || '',
    }));
    const csv = generateCSV(data, ['username', 'email', 'subjects']);
    downloadCSV(`guru-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const handleImport = async (rows: Record<string, string>[]) => {
    const res = await fetch('/api/admin/guru/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows }),
    });
    return res.json();
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Manajemen Guru</h1>
        <div className={styles.toolbarButtons}>
          <button className={styles.exportBtn} onClick={handleExport}>
             Export CSV
          </button>
          <button className={styles.exportBtn} onClick={() => setShowImport(true)}>
             Import Masal
          </button>
          <button
            className={styles.addButton}
            onClick={() => {
              setEditingId(null);
              setForm({ username: '', email: '', password: '', subjects: [] });
              setShowModal(true);
            }}
          >
            + Tambah Guru
          </button>
        </div>
      </div>

      <div className={styles.searchWrapper}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Cari guru berdasarkan username, email, atau mapel..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className={styles.searchClear} onClick={() => setSearch('')}>
            ×
          </button>
        )}
      </div>

      {search && (
        <div className={styles.searchResultInfo}>
          Menampilkan {filteredGuru.length} dari {guru.length} guru
        </div>
      )}

      {selected.length > 0 && (
        <div className={styles.bulkBar}>
          <div className={styles.bulkInfo}>
            <strong>{selected.length}</strong> guru terpilih
          </div>
          <div className={styles.bulkActions}>
            <button
              className={styles.bulkDeleteBtn}
              onClick={handleBulkDelete}
              disabled={bulkLoading}
            >
              {bulkLoading ? 'Menghapus...' : ' Hapus Terpilih'}
            </button>
            <button className={styles.bulkClearBtn} onClick={clearSelection}>
              ✕ Batal
            </button>
          </div>
        </div>
      )}

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th style={{ width: 40 }}>
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAll}
                />
              </th>
              <th>Username</th>
              <th>Email</th>
              <th>Mata Pelajaran</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredGuru.map((item) => (
              <tr
                key={item._id}
                className={selected.includes(item._id) ? styles.rowSelected : ''}
              >
                <td>
                  <input
                    type="checkbox"
                    checked={selected.includes(item._id)}
                    onChange={() => toggleSelect(item._id)}
                  />
                </td>
                <td>{item.username}</td>
                <td>{item.email}</td>
                <td>
                  {item.subjects && item.subjects.length > 0
                    ? item.subjects.join(', ')
                    : '-'}
                </td>
                <td>
                  <button
                    className={`${styles.actionButton} ${styles.actionEdit}`}
                    onClick={() => handleEdit(item)}
                  >
                    Edit
                  </button>
                  <button
                    className={`${styles.actionButton} ${styles.actionDelete}`}
                    onClick={() => handleDelete(item._id)}
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
            {filteredGuru.length === 0 && (
              <tr>
                <td colSpan={5} className={styles.emptyState}>
                  {search
                    ? `Tidak ada guru yang cocok dengan "${search}"`
                    : 'Belum ada data guru'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Tambah/Edit */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>{editingId ? 'Edit Guru' : 'Tambah Guru'}</h2>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div>
                <label>Username</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                />
              </div>
              <div>
                <label>Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              
              {/* INPUT CHECKBOX MATA PELAJARAN */}
              <div>
                <label>Mata Pelajaran (Bisa pilih lebih dari 1)</label>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                  gap: '10px',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  padding: '10px',
                  background: '#f8f9fc',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                }}>
                  {SUBJECTS_LIST.map((subj) => (
                    <label key={subj} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      color: 'var(--ink-900)',
                    }}>
                      <input
                        type="checkbox"
                        checked={form.subjects.includes(subj)}
                        onChange={() => handleSubjectToggle(subj)}
                        style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                      />
                      {subj}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label>Password {editingId && '(kosongkan jika tidak diubah)'}</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editingId ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}
                  required={!editingId}
                  minLength={6}
                />
              </div>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.modalCancel}
                  onClick={() => setShowModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className={styles.modalSubmit} disabled={loading}>
                  {loading ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImport && (
        <ImportModal
          title="Import Massal Guru"
          description="Upload file CSV berisi data guru. Kolom: username, email, password, subjects (pisahkan dengan koma jika lebih dari 1)."
          templateHeaders={['username', 'email', 'password', 'subjects']}
          templateExample={{
            username: 'guru_baru',
            email: 'guru@sekolah.com',
            password: 'password123',
            subjects: 'Matematika, Fisika', // Contoh format CSV
          }}
          onImport={handleImport}
          onClose={() => setShowImport(false)}
          onSuccess={fetchGuru}
        />
      )}
    </div>
  );
}