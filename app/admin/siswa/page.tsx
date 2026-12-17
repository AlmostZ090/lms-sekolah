// app/admin/siswa/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../admin-pages.module.css';
import ImportModal from '../_components/ImportModal';
import { generateCSV, downloadCSV } from '@/lib/csv';

interface Siswa {
  _id: string;
  username: string;
  email: string;
  role: string;
  class?: { _id: string; name: string; grade: string; major: string } | null;
}

interface Kelas {
  _id: string;
  name: string;
  grade: string;
  major: string;
}

export default function SiswaPage() {
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    class: '',
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [showBulkMoveModal, setShowBulkMoveModal] = useState(false);
  const [bulkMoveClass, setBulkMoveClass] = useState('');

  const fetchSiswa = async () => {
    try {
      const res = await fetch('/api/admin/siswa');
      const data = await res.json();
      if (data.success) setSiswa(data.data);
    } catch (error) {
      console.error('Error fetching siswa:', error);
    }
  };

  const fetchKelas = async () => {
    try {
      const res = await fetch('/api/admin/kelas');
      const data = await res.json();
      if (data.success) setKelasList(data.data);
    } catch (error) {
      console.error('Error fetching kelas:', error);
    }
  };

  useEffect(() => {
    fetchSiswa();
    fetchKelas();
  }, []);

  const filteredSiswa = siswa.filter((item) => {
    const k = search.toLowerCase();
    return (
      item.username.toLowerCase().includes(k) ||
      item.email.toLowerCase().includes(k)
    );
  });

  // ===== CHECKBOX =====
  const toggleSelect = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const allIds = filteredSiswa.map((s) => s._id);
    const allSelected = allIds.every((id) => selected.includes(id));
    if (allSelected) {
      // Uncheck semua yang ada di filtered
      setSelected((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      // Check semua yang ada di filtered
      setSelected((prev) => [...new Set([...prev, ...allIds])]);
    }
  };

  const clearSelection = () => setSelected([]);

  const allFilteredSelected =
    filteredSiswa.length > 0 &&
    filteredSiswa.every((s) => selected.includes(s._id));

  // ===== BULK ACTIONS =====
  const handleBulkDelete = async () => {
    if (selected.length === 0) return;
    if (!confirm(`Yakin hapus ${selected.length} siswa terpilih?`)) return;

    setBulkLoading(true);
    try {
      const res = await fetch('/api/admin/siswa/bulk', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selected }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setSelected([]);
        fetchSiswa();
      } else {
        alert(data.message);
      }
    } catch {
      alert('Terjadi kesalahan');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleBulkMove = async () => {
    if (selected.length === 0) return;
    setBulkLoading(true);
    try {
      const res = await fetch('/api/admin/siswa/bulk', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selected,
          update: { class: bulkMoveClass || null },
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setSelected([]);
        setShowBulkMoveModal(false);
        setBulkMoveClass('');
        fetchSiswa();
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
      const url = editingId ? `/api/admin/siswa/${editingId}` : '/api/admin/siswa';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        fetchSiswa();
        setShowModal(false);
        setEditingId(null);
        setForm({ username: '', email: '', password: '', class: '' });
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
    if (!confirm('Yakin hapus siswa ini?')) return;
    try {
      const res = await fetch(`/api/admin/siswa/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchSiswa();
        setSelected((prev) => prev.filter((x) => x !== id));
      } else {
        alert(data.message || 'Gagal menghapus');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Terjadi kesalahan');
    }
  };

  const handleEdit = (item: Siswa) => {
    if (!item._id) return;
    setEditingId(item._id);
    setForm({
      username: item.username,
      email: item.email,
      password: '',
      class: item.class?._id || '',
    });
    setShowModal(true);
  };

  const handleExport = () => {
    const data = siswa.map((s) => ({
      username: s.username,
      email: s.email,
      className: s.class?.name || '',
    }));
    const csv = generateCSV(data, ['username', 'email', 'className']);
    downloadCSV(`siswa-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const handleImport = async (rows: Record<string, string>[]) => {
    const res = await fetch('/api/admin/siswa/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows }),
    });
    return res.json();
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Manajemen Siswa</h1>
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
              setForm({ username: '', email: '', password: '', class: '' });
              setShowModal(true);
            }}
          >
            + Tambah Siswa
          </button>
        </div>
      </div>

      <div className={styles.searchWrapper}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Cari siswa berdasarkan username atau email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button
            className={styles.searchClear}
            onClick={() => setSearch('')}
            title="Hapus pencarian"
          >
            ×
          </button>
        )}
      </div>

      {search && (
        <div className={styles.searchResultInfo}>
          Menampilkan {filteredSiswa.length} dari {siswa.length} siswa
        </div>
      )}

      {/* ===== BULK ACTION BAR ===== */}
      {selected.length > 0 && (
        <div className={styles.bulkBar}>
          <div className={styles.bulkInfo}>
            <strong>{selected.length}</strong> siswa terpilih
          </div>
          <div className={styles.bulkActions}>
            <button
              className={styles.bulkMoveBtn}
              onClick={() => setShowBulkMoveModal(true)}
              disabled={bulkLoading}
            >
              🔄 Pindah Kelas
            </button>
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
                  title={allFilteredSelected ? 'Batal pilih semua' : 'Pilih semua'}
                />
              </th>
              <th>Username</th>
              <th>Email</th>
              <th>Kelas</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredSiswa.map((item) => (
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
                  {item.class
                    ? `${item.class.name} (${item.class.grade} ${item.class.major})`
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
            {filteredSiswa.length === 0 && (
              <tr>
                <td colSpan={5} className={styles.emptyState}>
                  {search
                    ? `Tidak ada siswa yang cocok dengan "${search}"`
                    : 'Belum ada data siswa'}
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
            <h2>{editingId ? 'Edit Siswa' : 'Tambah Siswa'}</h2>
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
              <div>
                <label>Kelas</label>
                <select
                  value={form.class}
                  onChange={(e) => setForm({ ...form, class: e.target.value })}
                >
                  <option value="">-- Belum ada kelas --</option>
                  {kelasList.map((kelas) => (
                    <option key={kelas._id} value={kelas._id}>
                      {kelas.name} ({kelas.grade} {kelas.major})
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

      {/* Modal Import */}
      {showImport && (
        <ImportModal
          title="Import Massal Siswa"
          description="Upload file CSV berisi data siswa. Kolom: username, email, password, className (opsional, harus nama kelas yang sudah ada)."
          templateHeaders={['username', 'email', 'password', 'className']}
          templateExample={{
            username: 'siswa_baru',
            email: 'siswa@sekolah.com',
            password: 'password123',
            className: 'X PPLG 1',
          }}
          onImport={handleImport}
          onClose={() => setShowImport(false)}
          onSuccess={fetchSiswa}
        />
      )}

      {/* Modal Bulk Move */}
      {showBulkMoveModal && (
        <div
          className={styles.modalOverlay}
          onClick={() => setShowBulkMoveModal(false)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 420 }}
          >
            <h2>🔄 Pindah Kelas</h2>
            <div className={styles.modalInfo}>
              <strong>{selected.length}</strong> siswa akan dipindahkan ke kelas baru.
            </div>
            <div className={styles.modalForm}>
              <div>
                <label>Kelas Baru</label>
                <select
                  value={bulkMoveClass}
                  onChange={(e) => setBulkMoveClass(e.target.value)}
                >
                  <option value="">-- Keluarkan dari kelas --</option>
                  {kelasList.map((kelas) => (
                    <option key={kelas._id} value={kelas._id}>
                      {kelas.name} ({kelas.grade} {kelas.major})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancel}
                onClick={() => setShowBulkMoveModal(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className={styles.modalSubmit}
                onClick={handleBulkMove}
                disabled={bulkLoading}
              >
                {bulkLoading ? 'Memproses...' : 'Pindahkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}