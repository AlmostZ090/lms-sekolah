// app/admin/kelas/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../admin-pages.module.css';
import ImportModal from '../_components/ImportModal';
import { generateCSV, downloadCSV } from '@/lib/csv';

interface Kelas {
  _id: string;
  name: string;
  grade: string;
  major: string;
  homeroomTeacher: { _id: string; username: string; email: string } | null;
  students: { _id: string; username: string }[];
  academicYear: string;
}

interface Guru {
  _id: string;
  username: string;
  email: string;
}

interface FormData {
  name: string;
  grade: string;
  major: string;
  homeroomTeacher: string;
  students: string[];
  academicYear: string;
}

export default function KelasPage() {
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [guruList, setGuruList] = useState<Guru[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({
    name: '',
    grade: '',
    major: '',
    homeroomTeacher: '',
    students: [],
    academicYear: '',
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  const fetchKelas = async () => {
    try {
      const res = await fetch('/api/admin/kelas');
      const data = await res.json();
      if (data.success) setKelas(data.data);
    } catch (error) {
      console.error('Error fetching kelas:', error);
    }
  };

  const fetchGuru = async () => {
    try {
      const res = await fetch('/api/admin/guru');
      const data = await res.json();
      if (data.success) setGuruList(data.data);
    } catch (error) {
      console.error('Error fetching guru:', error);
    }
  };

  useEffect(() => {
    fetchKelas();
    fetchGuru();
  }, []);

  const filteredKelas = kelas.filter((item) => {
    const keyword = search.toLowerCase();
    return (
      item.name.toLowerCase().includes(keyword) ||
      item.grade.toLowerCase().includes(keyword) ||
      item.major.toLowerCase().includes(keyword) ||
      (item.homeroomTeacher?.username || '').toLowerCase().includes(keyword)
    );
  });

  // ===== CHECKBOX =====
  const toggleSelect = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const allIds = filteredKelas.map((k) => k._id);
    const allSelected = allIds.every((id) => selected.includes(id));
    if (allSelected) {
      setSelected((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelected((prev) => [...new Set([...prev, ...allIds])]);
    }
  };

  const clearSelection = () => setSelected([]);

  const allFilteredSelected =
    filteredKelas.length > 0 && filteredKelas.every((k) => selected.includes(k._id));

  // ===== BULK DELETE =====
  const handleBulkDelete = async () => {
    if (selected.length === 0) return;
    if (
      !confirm(
        `Yakin hapus ${selected.length} kelas terpilih?\n\nCatatan:\n• Siswa di kelas ini akan dilepas (tidak dihapus)\n• Jadwal mengajar untuk kelas ini akan dihapus`
      )
    )
      return;

    setBulkLoading(true);
    try {
      const res = await fetch('/api/admin/kelas/bulk', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selected }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setSelected([]);
        fetchKelas();
      } else {
        alert(data.message);
      }
    } catch {
      alert('Terjadi kesalahan');
    } finally {
      setBulkLoading(false);
    }
  };

  // ===== CRUD SINGLE =====
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `/api/admin/kelas/${editingId}` : '/api/admin/kelas';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        fetchKelas();
        setShowModal(false);
        setEditingId(null);
        setForm({
          name: '',
          grade: '',
          major: '',
          homeroomTeacher: '',
          students: [],
          academicYear: '',
        });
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
    if (!confirm('Yakin hapus kelas ini? Siswa akan dilepas dari kelas.')) return;
    try {
      const res = await fetch(`/api/admin/kelas/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchKelas();
        setSelected((prev) => prev.filter((x) => x !== id));
      } else {
        alert(data.message || 'Gagal menghapus');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Terjadi kesalahan');
    }
  };

  const handleEdit = (item: Kelas) => {
    if (!item._id) return;
    setEditingId(item._id);
    setForm({
      name: item.name,
      grade: item.grade,
      major: item.major,
      homeroomTeacher: item.homeroomTeacher?._id || '',
      students: item.students.map((s) => s._id),
      academicYear: item.academicYear,
    });
    setShowModal(true);
  };

  const handleExport = () => {
    const data = kelas.map((k) => ({
      name: k.name,
      grade: k.grade,
      major: k.major,
      academicYear: k.academicYear,
      homeroomTeacherUsername: k.homeroomTeacher?.username || '',
    }));
    const csv = generateCSV(data, [
      'name',
      'grade',
      'major',
      'academicYear',
      'homeroomTeacherUsername',
    ]);
    downloadCSV(`kelas-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const handleImport = async (rows: Record<string, string>[]) => {
    const res = await fetch('/api/admin/kelas/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows }),
    });
    return res.json();
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Manajemen Kelas</h1>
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
              setForm({
                name: '',
                grade: '',
                major: '',
                homeroomTeacher: '',
                students: [],
                academicYear: '',
              });
              setShowModal(true);
            }}
          >
            + Tambah Kelas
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
          placeholder="Cari kelas berdasarkan nama, tingkat, jurusan, atau wali kelas..."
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
          Menampilkan {filteredKelas.length} dari {kelas.length} kelas
        </div>
      )}

      {/* BULK ACTION BAR */}
      {selected.length > 0 && (
        <div className={styles.bulkBar}>
          <div className={styles.bulkInfo}>
            <strong>{selected.length}</strong> kelas terpilih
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
              <th>Nama Kelas</th>
              <th>Wali Kelas</th>
              <th>Jumlah Siswa</th>
              <th>Tahun Ajaran</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredKelas.map((item) => (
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
                <td>{item.name}</td>
                <td>{item.homeroomTeacher?.username || '-'}</td>
                <td>{item.students.length}</td>
                <td>{item.academicYear}</td>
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
            {filteredKelas.length === 0 && (
              <tr>
                <td colSpan={6} className={styles.emptyState}>
                  {search
                    ? `Tidak ada kelas yang cocok dengan "${search}"`
                    : 'Belum ada data kelas'}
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
            <h2>{editingId ? 'Edit Kelas' : 'Tambah Kelas'}</h2>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div>
                <label>Nama Kelas</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: X PPLG 1"
                  required
                />
              </div>
              <div>
                <label>Tingkat</label>
                <input
                  type="text"
                  value={form.grade}
                  onChange={(e) => setForm({ ...form, grade: e.target.value })}
                  placeholder="X, XI, XII"
                  required
                />
              </div>
              <div>
                <label>Jurusan</label>
                <input
                  type="text"
                  value={form.major}
                  onChange={(e) => setForm({ ...form, major: e.target.value })}
                  placeholder="IPA, IPS, PPLG"
                  required
                />
              </div>
              <div>
                <label>Tahun Ajaran</label>
                <input
                  type="text"
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  placeholder="2025/2026"
                  required
                />
              </div>
              <div>
                <label>Wali Kelas</label>
                <select
                  value={form.homeroomTeacher}
                  onChange={(e) => setForm({ ...form, homeroomTeacher: e.target.value })}
                >
                  <option value="">-- Belum ada wali kelas --</option>
                  {guruList.map((guru) => (
                    <option key={guru._id} value={guru._id}>
                      {guru.username} - {guru.email}
                    </option>
                  ))}
                </select>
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
          title="Import Massal Kelas"
          description="Upload file CSV berisi data kelas. Kolom: name, grade, major, academicYear, homeroomTeacherUsername (opsional)."
          templateHeaders={[
            'name',
            'grade',
            'major',
            'academicYear',
            'homeroomTeacherUsername',
          ]}
          templateExample={{
            name: 'X PPLG 1',
            grade: 'X',
            major: 'PPLG',
            academicYear: '2025/2026',
            homeroomTeacherUsername: 'guru1',
          }}
          onImport={handleImport}
          onClose={() => setShowImport(false)}
          onSuccess={fetchKelas}
        />
      )}
    </div>
  );
}