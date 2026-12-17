// app/admin/jadwal/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../admin-pages.module.css';
import ImportModal from '../_components/ImportModal';
import { generateCSV, downloadCSV } from '@/lib/csv';

interface Jadwal {
  _id: string;
  teacher: { _id: string; username: string; email: string; subject?: string };
  class: { _id: string; name: string; grade: string; major: string };
  subject: string;
  day: string;
  startTime: string;
  endTime: string;
}

interface Guru {
  _id: string;
  username: string;
  email: string;
  subject?: string;
}

interface Kelas {
  _id: string;
  name: string;
  grade: string;
  major: string;
}

export default function JadwalPage() {
  const [jadwal, setJadwal] = useState<Jadwal[]>([]);
  const [guruList, setGuruList] = useState<Guru[]>([]);
  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    teacher: '',
    class: '',
    subject: '',
    day: '',
    startTime: '',
    endTime: '',
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const fetchJadwal = async () => {
    try {
      const res = await fetch('/api/admin/jadwal');
      const data = await res.json();
      if (data.success) setJadwal(data.data);
    } catch (error) {
      console.error('Error fetching jadwal:', error);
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
    fetchJadwal();
    fetchGuru();
    fetchKelas();
  }, []);

  const filteredJadwal = jadwal.filter((item) => {
    const keyword = search.toLowerCase();
    return (
      (item.teacher?.username || '').toLowerCase().includes(keyword) ||
      (item.class?.name || '').toLowerCase().includes(keyword) ||
      item.subject.toLowerCase().includes(keyword) ||
      item.day.toLowerCase().includes(keyword)
    );
  });

  const handleTeacherChange = (teacherId: string) => {
    const selectedTeacher = guruList.find((g) => g._id === teacherId);
    setForm({
      ...form,
      teacher: teacherId,
      subject: selectedTeacher?.subject || '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `/api/admin/jadwal/${editingId}` : '/api/admin/jadwal';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        fetchJadwal();
        setShowModal(false);
        setEditingId(null);
        setForm({
          teacher: '',
          class: '',
          subject: '',
          day: '',
          startTime: '',
          endTime: '',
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
    if (!confirm('Yakin hapus jadwal ini?')) return;
    try {
      const res = await fetch(`/api/admin/jadwal/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchJadwal();
      } else {
        alert(data.message || 'Gagal menghapus');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Terjadi kesalahan');
    }
  };

  const handleEdit = (item: Jadwal) => {
    if (!item._id) return;
    setEditingId(item._id);
    setForm({
      teacher: item.teacher?._id || '',
      class: item.class?._id || '',
      subject: item.subject || '',
      day: item.day || '',
      startTime: item.startTime || '',
      endTime: item.endTime || '',
    });
    setShowModal(true);
  };

  const handleExport = () => {
    const data = jadwal.map((j) => ({
      teacherUsername: j.teacher?.username || '',
      className: j.class?.name || '',
      subject: j.subject,
      day: j.day,
      startTime: j.startTime,
      endTime: j.endTime,
    }));
    const csv = generateCSV(data, [
      'teacherUsername',
      'className',
      'subject',
      'day',
      'startTime',
      'endTime',
    ]);
    downloadCSV(`jadwal-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const handleImport = async (rows: Record<string, string>[]) => {
    const res = await fetch('/api/admin/jadwal/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows }),
    });
    return res.json();
  };

  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Manajemen Jadwal</h1>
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
                teacher: '',
                class: '',
                subject: '',
                day: '',
                startTime: '',
                endTime: '',
              });
              setShowModal(true);
            }}
          >
            + Tambah Jadwal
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
          placeholder="Cari jadwal berdasarkan guru, kelas, mapel, atau hari..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className={styles.searchClear} onClick={() => setSearch('')} title="Hapus pencarian">
            ×
          </button>
        )}
      </div>

      {search && (
        <div className={styles.searchResultInfo}>
          Menampilkan {filteredJadwal.length} dari {jadwal.length} jadwal
        </div>
      )}

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Hari</th>
              <th>Guru</th>
              <th>Kelas</th>
              <th>Mata Pelajaran</th>
              <th>Jam Mulai</th>
              <th>Jam Selesai</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredJadwal.map((item) => (
              <tr key={item._id}>
                <td>{item.day}</td>
                <td>{item.teacher?.username || '-'}</td>
                <td>{item.class?.name || '-'}</td>
                <td>{item.subject}</td>
                <td>{item.startTime}</td>
                <td>{item.endTime}</td>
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
            {filteredJadwal.length === 0 && (
              <tr>
                <td colSpan={7} className={styles.emptyState}>
                  {search
                    ? `Tidak ada jadwal yang cocok dengan "${search}"`
                    : 'Belum ada data jadwal'}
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
            <h2>{editingId ? 'Edit Jadwal' : 'Tambah Jadwal'}</h2>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div>
                <label>Guru</label>
                <select
                  value={form.teacher}
                  onChange={(e) => handleTeacherChange(e.target.value)}
                  required
                >
                  <option value="">Pilih Guru</option>
                  {guruList.map((guru) => (
                    <option key={guru._id} value={guru._id}>
                      {guru.username} {guru.subject ? `- ${guru.subject}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Mata Pelajaran (otomatis dari guru)</label>
                <input
                  type="text"
                  value={form.subject}
                  readOnly
                  placeholder="Pilih guru terlebih dahulu"
                  style={{ background: '#f3f4f6', cursor: 'not-allowed' }}
                />
              </div>
              <div>
                <label>Kelas</label>
                <select
                  value={form.class}
                  onChange={(e) => setForm({ ...form, class: e.target.value })}
                  required
                >
                  <option value="">Pilih Kelas</option>
                  {kelasList.map((kelas) => (
                    <option key={kelas._id} value={kelas._id}>
                      {kelas.name} ({kelas.grade} {kelas.major})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Hari</label>
                <select
                  value={form.day}
                  onChange={(e) => setForm({ ...form, day: e.target.value })}
                  required
                >
                  <option value="">Pilih Hari</option>
                  {days.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Jam Mulai</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  required
                />
              </div>
              <div>
                <label>Jam Selesai</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  required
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

      {/* Modal Import */}
      {showImport && (
        <ImportModal
          title="Import Massal Jadwal"
          description="Upload file CSV berisi data jadwal. Kolom: teacherUsername, className, day, startTime (HH:MM), endTime (HH:MM). Subject otomatis dari data guru."
          templateHeaders={['teacherUsername', 'className', 'day', 'startTime', 'endTime']}
          templateExample={{
            teacherUsername: 'guru1',
            className: 'X PPLG 1',
            day: 'Senin',
            startTime: '07:30',
            endTime: '09:00',
          }}
          onImport={handleImport}
          onClose={() => setShowImport(false)}
          onSuccess={fetchJadwal}
        />
      )}
    </div>
  );
}