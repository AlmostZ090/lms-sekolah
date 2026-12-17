// app/guru/assesmen/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../guru-pages.module.css';

type AssessmentType = 'KUIS' | 'UJIAN' | 'TUGAS' | 'PROJECT';
type QuestionType = 'PG' | 'ESSAY';

const TYPE_INFO: Record<AssessmentType, { label: string; icon: string; color: string }> = {
  KUIS: { label: 'Kuis', icon: '❓', color: '#8b5cf6' },
  UJIAN: { label: 'Ujian', icon: '📋', color: '#dc2626' },
  TUGAS: { label: 'Tugas', icon: '📝', color: '#2563eb' },
  PROJECT: { label: 'Project', icon: '🎨', color: '#059669' },
};

interface Kelas { _id: string; name: string; grade: string; major: string; }

interface Question {
  _id?: string;
  type: QuestionType;
  question: string;
  options: string[];
  correctAnswer: number | null;
  points: number;
}

interface Assessment {
  _id: string;
  type: AssessmentType;
  class: Kelas;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  deadline?: string;
  startTime?: string;
  endTime?: string;
  maxScore: number;
  questions: Question[];
  submissionCount: number;
  gradedCount: number;
  totalStudents: number;
}

interface Submission {
  _id: string;
  student: { _id: string; username: string; email: string };
  fileUrl: string;
  fileName: string;
  answers: {
    questionId: string;
    selectedOption: number | null;
    answer: string;
    autoScore: number;
  }[];
  grade: number | null;
  feedback: string;
  createdAt: string;
}

const emptyPg = (): Question => ({
  type: 'PG',
  question: '',
  options: ['', '', '', ''],
  correctAnswer: null,
  points: 1,
});

const emptyEssay = (): Question => ({
  type: 'ESSAY',
  question: '',
  options: [],
  correctAnswer: null,
  points: 1,
});

export default function AssesmenPage() {
  const [list, setList] = useState<Assessment[]>([]);
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [activeTab, setActiveTab] = useState<'ALL' | AssessmentType>('ALL');

  const [showModal, setShowModal] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);

  const [form, setForm] = useState({
    class: '',
    type: 'TUGAS' as AssessmentType,
    title: '',
    description: '',
    deadline: '',
    startTime: '',
    endTime: '',
    maxScore: 100,
  });
  const [questions, setQuestions] = useState<Question[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const [detail, setDetail] = useState<Assessment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  // Ubah state menjadi object submission
  const [gradingData, setGradingData] = useState<Submission | null>(null);
  const [gradeForm, setGradeForm] = useState({ grade: '', feedback: '' });

  const fetchAll = async () => {
    const [aRes, kRes] = await Promise.all([
      fetch('/api/guru/assesmen'),
      fetch('/api/guru/kelas'),
    ]);
    const aData = await aRes.json();
    const kData = await kRes.json();
    if (aData.success) setList(aData.data);
    if (kData.success) setClasses(kData.data.allClasses || kData.data.teachingClasses || []);
  };

  useEffect(() => { fetchAll(); }, []);

  const filtered = activeTab === 'ALL' ? list : list.filter((a) => a.type === activeTab);
  const isQuestionType = form.type === 'KUIS' || form.type === 'UJIAN';
  const totalPoints = questions.reduce((sum, q) => sum + (q.points || 0), 0);

  const openCreate = (type?: AssessmentType) => {
    setForm({
      class: '',
      type: type || 'TUGAS',
      title: '',
      description: '',
      deadline: '',
      startTime: '',
      endTime: '',
      maxScore: 100,
    });
    setQuestions([]);
    setFile(null);
    setShowTypePicker(false);
    setShowModal(true);
  };

  const addQuestion = (type: QuestionType) => {
    setQuestions([...questions, type === 'PG' ? emptyPg() : emptyEssay()]);
  };

  const updateQuestion = (index: number, patch: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const newOpts = [...q.options];
        newOpts[oIndex] = value;
        return { ...q, options: newOpts };
      })
    );
  };

  const addOption = (qIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === qIndex ? { ...q, options: [...q.options, ''] } : q))
    );
  };

  const removeOption = (qIndex: number, oIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const newOpts = q.options.filter((_, oi) => oi !== oIndex);
        let newCorrect = q.correctAnswer;
        if (newCorrect === oIndex) newCorrect = null;
        else if (newCorrect !== null && newCorrect > oIndex) newCorrect -= 1;
        return { ...q, options: newOpts, correctAnswer: newCorrect };
      })
    );
  };

  const removeQuestion = (index: number) => {
    if (!confirm('Hapus soal ini?')) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isQuestionType) {
      if (questions.length === 0) {
        alert('Tambahkan minimal 1 soal.');
        return;
      }
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (!q.question.trim()) {
          alert(`Soal #${i + 1} belum diisi.`);
          return;
        }
        if (q.type === 'PG') {
          if (q.options.some((o) => !o.trim())) {
            alert(`Soal #${i + 1}: semua opsi harus diisi.`);
            return;
          }
          if (q.correctAnswer === null) {
            alert(`Soal #${i + 1}: pilih jawaban yang benar.`);
            return;
          }
        }
      }
    }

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

      const res = await fetch('/api/guru/assesmen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          ...fileData,
          questions: isQuestionType ? questions : [],
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchAll();
        setShowModal(false);
      } else alert(data.message);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin hapus assesmen ini? Semua submission juga akan terhapus.')) return;
    const res = await fetch(`/api/guru/assesmen/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) fetchAll();
    else alert(data.message);
  };

  const openDetail = async (a: Assessment) => {
    setDetail(a);
    const res = await fetch(`/api/guru/assesmen/${a._id}/submissions`);
    const data = await res.json();
    if (data.success) setSubmissions(data.data);
  };

  const submitGrade = async () => {
    if (!detail || !gradingData) return;
    const res = await fetch(
      `/api/guru/assesmen/${detail._id}/submissions/${gradingData._id}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gradeForm),
      }
    );
    const data = await res.json();
    if (data.success) {
      setSubmissions((prev) =>
        prev.map((s) => (s._id === gradingData._id ? { ...s, ...data.data } : s))
      );
      setGradingData(null);
      setGradeForm({ grade: '', feedback: '' });
      fetchAll();
    } else alert(data.message);
  };

  const openGrading = (s: Submission) => {
    setGradingData(s);
    setGradeForm({
      grade: s.grade !== null && s.grade !== undefined ? String(s.grade) : '',
      feedback: s.feedback || '',
    });
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1>Assesmen</h1>
        <button className={styles.addButton} onClick={() => setShowTypePicker(true)}>
          + Buat Assesmen
        </button>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'ALL' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('ALL')}
        >
          Semua ({list.length})
        </button>
        {(Object.keys(TYPE_INFO) as AssessmentType[]).map((t) => {
          const count = list.filter((a) => a.type === t).length;
          return (
            <button
              key={t}
              className={`${styles.tab} ${activeTab === t ? styles.tabActive : ''}`}
              onClick={() => setActiveTab(t)}
            >
              {TYPE_INFO[t].icon} {TYPE_INFO[t].label} ({count})
            </button>
          );
        })}
      </div>

      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Tipe</th>
              <th>Judul</th>
              <th>Kelas</th>
              <th>Deadline / Waktu</th>
              <th>Progres</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => {
              const info = TYPE_INFO[a.type];
              const percent = a.totalStudents > 0 ? (a.submissionCount / a.totalStudents) * 100 : 0;
              return (
                <tr key={a._id}>
                  <td>
                    <span
                      className={styles.typeBadge}
                      style={{ background: `${info.color}15`, color: info.color }}
                    >
                      {info.icon} {info.label}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{a.title}</div>
                    {a.questions?.length > 0 && (
                      <div style={{ fontSize: '0.72rem', color: '#8891a3', marginTop: 2 }}>
                        {a.questions.length} soal
                      </div>
                    )}
                  </td>
                  <td>{a.class?.name}</td>
                  <td style={{ fontSize: '0.82rem' }}>
                    {a.type === 'UJIAN' && a.startTime && a.endTime ? (
                      <>
                        <div>{new Date(a.startTime).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</div>
                        <div style={{ color: '#8891a3' }}>s/d {new Date(a.endTime).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</div>
                      </>
                    ) : a.deadline ? (
                      new Date(a.deadline).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
                    ) : (
                      <span style={{ color: '#8891a3' }}>-</span>
                    )}
                  </td>
                  <td>
                    <div className={styles.progressWrapper}>
                      <div className={styles.progressText}>
                        {a.submissionCount}/{a.totalStudents} kumpul
                        {a.submissionCount > 0 && ` • ${a.gradedCount}/${a.submissionCount} dinilai`}
                      </div>
                      <div className={styles.progressBar}>
                        <div className={styles.progressFill} style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <button
                      className={`${styles.actionButton} ${styles.actionView}`}
                      onClick={() => openDetail(a)}
                    >
                      Lihat
                    </button>
                    <button
                      className={`${styles.actionButton} ${styles.actionDelete}`}
                      onClick={() => handleDelete(a._id)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className={styles.emptyState}>
                  Belum ada assesmen {activeTab !== 'ALL' ? `tipe ${TYPE_INFO[activeTab].label}` : ''}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* TYPE PICKER */}
      {showTypePicker && (
        <div className={styles.modalOverlay} onClick={() => setShowTypePicker(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <h2>Pilih Tipe Assesmen</h2>
            <div className={styles.typePicker}>
              {(Object.keys(TYPE_INFO) as AssessmentType[]).map((t) => (
                <button
                  key={t}
                  className={styles.typePickerItem}
                  onClick={() => openCreate(t)}
                >
                  <div
                    className={styles.typePickerIcon}
                    style={{ background: `${TYPE_INFO[t].color}15`, color: TYPE_INFO[t].color }}
                  >
                    {TYPE_INFO[t].icon}
                  </div>
                  <div className={styles.typePickerLabel}>{TYPE_INFO[t].label}</div>
                </button>
              ))}
            </div>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancel}
                onClick={() => setShowTypePicker(false)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE FORM */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: isQuestionType ? 720 : 500 }}
          >
            <h2>
              {TYPE_INFO[form.type].icon} Buat {TYPE_INFO[form.type].label}
            </h2>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div>
                <label>Judul</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={`Judul ${TYPE_INFO[form.type].label}`}
                  required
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
                  {classes.map((k) => (
                    <option key={k._id} value={k._id}>
                      {k.name} ({k.grade} {k.major})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Deskripsi</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Deskripsi atau instruksi..."
                />
              </div>

              {form.type === 'UJIAN' ? (
                <>
                  <div>
                    <label>Waktu Mulai</label>
                    <input
                      type="datetime-local"
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label>Waktu Selesai</label>
                    <input
                      type="datetime-local"
                      value={form.endTime}
                      onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                      required
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label>Deadline</label>
                  <input
                    type="datetime-local"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  />
                </div>
              )}

              <div>
                <label>Nilai Maksimal</label>
                <input
                  type="number"
                  value={form.maxScore}
                  onChange={(e) => setForm({ ...form, maxScore: Number(e.target.value) })}
                  min={1}
                  max={1000}
                />
              </div>

              {isQuestionType && (
                <div className={styles.questionBuilder}>
                  <div className={styles.questionBuilderHeader}>
                    <div className={styles.questionBuilderTitle}>
                      Soal ({questions.length})
                    </div>
                    <div className={styles.questionActions}>
                      <button
                        type="button"
                        className={`${styles.questionAddBtn} ${styles.questionAddPg}`}
                        onClick={() => addQuestion('PG')}
                      >
                        + Pilihan Ganda
                      </button>
                      <button
                        type="button"
                        className={`${styles.questionAddBtn} ${styles.questionAddEssay}`}
                        onClick={() => addQuestion('ESSAY')}
                      >
                        + Essai
                      </button>
                    </div>
                  </div>

                  {questions.length === 0 && (
                    <div className={styles.questionEmpty}>
                      Belum ada soal. Klik tombol di atas untuk menambah soal.
                    </div>
                  )}

                  {questions.map((q, qi) => (
                    <div key={qi} className={styles.questionItem}>
                      <div className={styles.questionItemHeader}>
                        <div className={styles.questionNumber}>
                          Soal #{qi + 1}
                          <span
                            className={`${styles.questionTypeTag} ${
                              q.type === 'PG' ? styles.questionTypePg : styles.questionTypeEssay
                            }`}
                          >
                            {q.type === 'PG' ? 'Pilihan Ganda' : 'Essai'}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={styles.questionRemoveBtn}
                          onClick={() => removeQuestion(qi)}
                          title="Hapus soal"
                        >
                          ✕
                        </button>
                      </div>

                      <div className={styles.questionField}>
                        <label>Pertanyaan</label>
                        <textarea
                          value={q.question}
                          onChange={(e) => updateQuestion(qi, { question: e.target.value })}
                          placeholder="Tulis pertanyaan di sini..."
                          rows={2}
                        />
                      </div>

                      {q.type === 'PG' && (
                        <div className={styles.questionField}>
                          <label>Opsi Jawaban (pilih radio untuk jawaban benar)</label>
                          <div className={styles.optionsList}>
                            {q.options.map((opt, oi) => (
                              <div key={oi} className={styles.optionRow}>
                                <input
                                  type="radio"
                                  name={`correct-${qi}`}
                                  checked={q.correctAnswer === oi}
                                  onChange={() => updateQuestion(qi, { correctAnswer: oi })}
                                  title="Tandai sebagai jawaban benar"
                                />
                                <span className={styles.optionLabel}>
                                  {String.fromCharCode(65 + oi)}.
                                </span>
                                <input
                                  type="text"
                                  className={styles.optionInput}
                                  value={opt}
                                  onChange={(e) => updateOption(qi, oi, e.target.value)}
                                  placeholder={`Opsi ${String.fromCharCode(65 + oi)}`}
                                />
                                {q.options.length > 2 && (
                                  <button
                                    type="button"
                                    className={styles.questionRemoveBtn}
                                    onClick={() => removeOption(qi, oi)}
                                    title="Hapus opsi"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                          {q.options.length < 6 && (
                            <button
                              type="button"
                              className={styles.questionAddBtn}
                              style={{ marginTop: 8, fontSize: '0.78rem', padding: '5px 12px' }}
                              onClick={() => addOption(qi)}
                            >
                              + Tambah Opsi
                            </button>
                          )}
                        </div>
                      )}

                      <div className={styles.pointsRow}>
                        <label>Poin:</label>
                        <input
                          type="number"
                          min={1}
                          value={q.points}
                          onChange={(e) =>
                            updateQuestion(qi, { points: Number(e.target.value) || 1 })
                          }
                        />
                      </div>
                    </div>
                  ))}

                  {questions.length > 0 && (
                    <div className={styles.totalPoints}>
                      <span>Total Poin</span>
                      <span className={styles.totalPointsValue}>{totalPoints}</span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label>Lampiran (opsional)</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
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

      {/* DETAIL & GRADING */}
      {detail && (
        <div className={styles.modalOverlay} onClick={() => setDetail(null)}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 900 }}
          >
            <h2>
              {TYPE_INFO[detail.type].icon} {detail.title}
            </h2>
            <div className={styles.modalInfo}>
              <strong>{detail.class?.name}</strong> •{' '}
              {submissions.length}/{detail.totalStudents} siswa mengumpulkan •{' '}
              {submissions.filter((s) => s.grade !== null).length} sudah dinilai
              {detail.questions?.length > 0 && ` • ${detail.questions.length} soal`}
            </div>

            <div className={styles.tableWrapper} style={{ maxHeight: 400, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>File / Jawaban</th>
                    <th>Waktu</th>
                    <th>Nilai</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s._id}>
                      <td>{s.student?.username}</td>
                      <td>
                        {s.fileName ? (
                          <a
                            href={s.fileUrl}
                            target="_blank"
                            rel="noopener"
                            className={styles.fileLink}
                          >
                            {s.fileName}
                          </a>
                        ) : s.answers?.length > 0 ? (
                          <span style={{ fontSize: '0.82rem', color: '#4b5468' }}>
                            {s.answers.length} jawaban
                          </span>
                        ) : (
                          <span style={{ color: '#8891a3' }}>-</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>
                        {new Date(s.createdAt).toLocaleString('id-ID', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td>
                        {s.grade !== null && s.grade !== undefined ? (
                          <span className={styles.gradeBadge}>
                            {s.grade}/{detail.maxScore}
                          </span>
                        ) : (
                          <span style={{ color: '#8891a3', fontSize: '0.82rem' }}>
                            Belum dinilai
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          className={`${styles.actionButton} ${styles.actionEdit}`}
                          onClick={() => openGrading(s)}
                        >
                          {s.grade !== null && s.grade !== undefined ? 'Edit Nilai' : 'Koreksi & Nilai'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {submissions.length === 0 && (
                    <tr>
                      <td colSpan={5} className={styles.emptyState}>
                        Belum ada siswa yang mengumpulkan
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className={styles.modalActions}>
              <button className={styles.modalCancel} onClick={() => setDetail(null)}>
                Tutup
              </button>
            </div>

            {/* MODAL KOREKSI JAWABAN (Diperbarui) */}
            {gradingData && (
              <div
                className={styles.modalOverlay}
                style={{ zIndex: 300 }}
                onClick={() => setGradingData(null)}
              >
                <div
                  className={styles.modalContent}
                  onClick={(e) => e.stopPropagation()}
                  style={{ maxWidth: 800 }}
                >
                  <h2>Koreksi Jawaban: {gradingData.student?.username}</h2>
                  
                  {/* DAFTAR SOAL & JAWABAN SISWA */}
                  {detail.questions && detail.questions.length > 0 ? (
                    <div style={{ maxHeight: '50vh', overflowY: 'auto', marginBottom: '20px', paddingRight: '10px' }}>
                      {detail.questions.map((q, qi) => {
                        const ans = gradingData.answers.find(
                          (a) => String(a.questionId) === String(q._id)
                        );
                        
                        return (
                          <div key={q._id || qi} className={styles.questionItem} style={{ marginBottom: '16px', padding: '16px', background: '#fafbfc' }}>
                            <div className={styles.questionHeader} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                              <strong style={{ fontSize: '0.9rem' }}>Soal #{qi + 1} ({q.type === 'PG' ? 'Pilihan Ganda' : 'Essai'})</strong>
                              <span style={{ fontSize: '0.8rem', color: '#8891a3' }}>Poin: {q.points}</span>
                            </div>
                            
                            <div style={{ fontSize: '0.95rem', marginBottom: '14px', fontWeight: 500, color: 'var(--ink-900)' }}>
                              {q.question}
                            </div>

                            {/* TAMPILAN JAWABAN PILIHAN GANDA */}
                            {q.type === 'PG' && q.options && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {q.options.map((opt, oi) => {
                                  const isSelected = ans?.selectedOption === oi;
                                  const isCorrect = q.correctAnswer === oi;
                                  
                                  // Warna: Hijau jika benar, Merah jika salah tapi dipilih siswa
                                  let bgColor = 'white';
                                  let borderColor = 'var(--border)';
                                  if (isCorrect) { bgColor = '#ecfdf5'; borderColor = '#10b981'; }
                                  else if (isSelected && !isCorrect) { bgColor = '#fef2f2'; borderColor = '#ef4444'; }

                                  return (
                                    <div key={oi} style={{
                                      padding: '8px 12px',
                                      borderRadius: '6px',
                                      border: `1px solid ${borderColor}`,
                                      background: bgColor,
                                      fontSize: '0.88rem',
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center'
                                    }}>
                                      <span>
                                        <strong style={{ marginRight: '8px' }}>{String.fromCharCode(65 + oi)}.</strong>
                                        {opt}
                                      </span>
                                      <div>
                                        {isCorrect && <span style={{ color: '#10b981', fontSize: '0.75rem', fontWeight: 600 }}>Kunci Jawaban</span>}
                                        {isSelected && <span style={{ color: isCorrect ? '#10b981' : '#ef4444', fontSize: '0.75rem', fontWeight: 600, marginLeft: '8px' }}>Jawaban Siswa</span>}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* TAMPILAN JAWABAN ESSAY */}
                            {q.type === 'ESSAY' && (
                              <div style={{
                                background: 'white',
                                padding: '12px',
                                borderRadius: '6px',
                                border: '1px solid var(--border)',
                                fontSize: '0.9rem',
                                whiteSpace: 'pre-wrap',
                                color: ans?.answer ? 'var(--ink-900)' : '#8891a3',
                                fontStyle: ans?.answer ? 'normal' : 'italic'
                              }}>
                                {ans?.answer || 'Siswa tidak menjawab pertanyaan ini.'}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={styles.modalInfo} style={{ marginBottom: 20 }}>
                      Assesmen ini tidak memiliki soal. Silakan cek file lampiran siswa (jika ada) lalu berikan nilai.
                    </div>
                  )}

                  {/* FORM INPUT NILAI */}
                  <div style={{ background: '#f8f9fc', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--ink-900)' }}>Beri Penilaian</h3>
                    <div className={styles.modalForm}>
                      <div>
                        <label>Nilai Total (0 - {detail.maxScore})</label>
                        <input
                          type="number"
                          value={gradeForm.grade}
                          onChange={(e) => setGradeForm({ ...gradeForm, grade: e.target.value })}
                          min={0}
                          max={detail.maxScore}
                          autoFocus
                        />
                      </div>
                      <div>
                        <label>Feedback untuk Siswa (Opsional)</label>
                        <textarea
                          value={gradeForm.feedback}
                          onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                          placeholder="Tulis komentar atau catatan perbaikan..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className={styles.modalActions} style={{ marginTop: '20px' }}>
                    <button
                      type="button"
                      className={styles.modalCancel}
                      onClick={() => setGradingData(null)}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      className={styles.modalSubmit}
                      onClick={submitGrade}
                    >
                      Simpan Nilai
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}