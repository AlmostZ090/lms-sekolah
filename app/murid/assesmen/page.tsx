// app/murid/assesmen/page.tsx
'use client';

import { useEffect, useState } from 'react';
import styles from '../murid.module.css';

type AssessmentType = 'KUIS' | 'UJIAN' | 'TUGAS' | 'PROJECT';

const TYPE_INFO: Record<AssessmentType, { label: string; icon: string; color: string }> = {
  KUIS: { label: 'Kuis', icon: '❓', color: '#8b5cf6' },
  UJIAN: { label: 'Ujian', icon: '📋', color: '#dc2626' },
  TUGAS: { label: 'Tugas', icon: '📝', color: '#2563eb' },
  PROJECT: { label: 'Project', icon: '🎨', color: '#059669' },
};

interface Question {
  _id: string;
  type: 'PG' | 'ESSAY';
  question: string;
  options?: string[];
  points: number;
}

interface Assessment {
  _id: string;
  type: AssessmentType;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  deadline?: string;
  startTime?: string;
  endTime?: string;
  maxScore: number;
  questions: Question[];
  teacher: { username: string; subject?: string };
  hasSubmitted: boolean;
  submission: { grade: number | null; feedback: string } | null;
}

interface AnswerState {
  questionId: string;
  selectedOption?: number | null;
  answer?: string;
}

export default function AssesmenMuridPage() {
  const [list, setList] = useState<Assessment[]>([]);
  const [activeTab, setActiveTab] = useState<'ALL' | AssessmentType>('ALL');
  const [loading, setLoading] = useState(true);

  // Modal kerjakan
  const [detail, setDetail] = useState<Assessment | null>(null);
  const [answers, setAnswers] = useState<AnswerState[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAll = async () => {
    try {
      const res = await fetch('/api/murid/assesmen');
      const data = await res.json();
      if (data.success) setList(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const filtered = activeTab === 'ALL' ? list : list.filter((a) => a.type === activeTab);

  const openDetail = (a: Assessment) => {
    setDetail(a);
    const init: AnswerState[] = (a.questions || []).map((q) => ({
      questionId: q._id,
      selectedOption: null,
      answer: '',
    }));
    setAnswers(init);
    setFile(null);
  };

  const updateAnswer = (qId: string, patch: Partial<AnswerState>) => {
    setAnswers((prev) =>
      prev.map((a) => (a.questionId === qId ? { ...a, ...patch } : a))
    );
  };

  const handleSubmit = async () => {
    if (!detail) return;

    for (let i = 0; i < detail.questions.length; i++) {
      const q = detail.questions[i];
      const ans = answers.find((a) => a.questionId === q._id);
      if (q.type === 'PG') {
        if (ans?.selectedOption === null || ans?.selectedOption === undefined) {
          alert(`Soal #${i + 1} belum dijawab.`);
          return;
        }
      } else {
        if (!ans?.answer?.trim()) {
          alert(`Soal #${i + 1} (essai) belum dijawab.`);
          return;
        }
      }
    }

    if ((detail.type === 'TUGAS' || detail.type === 'PROJECT') && !file && !detail.fileUrl) {
      alert('Silakan upload file terlebih dahulu.');
      return;
    }

    setSubmitting(true);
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

      const res = await fetch(`/api/murid/assesmen/${detail._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, ...fileData }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || 'Berhasil dikumpulkan!');
        setDetail(null);
        fetchAll();
      } else {
        alert(data.message);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className={styles.loading}><div className={styles.spinner}></div></div>;
  }

  return (
    <div>
      <h1 className={styles.pageTitle}>Assesmen</h1>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
        <button
          onClick={() => setActiveTab('ALL')}
          style={{
            padding: '8px 16px', borderRadius: 6, border: '1px solid var(--border)',
            background: activeTab === 'ALL' ? 'var(--navy-900)' : 'white',
            color: activeTab === 'ALL' ? 'white' : 'var(--ink-600)',
            fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
          }}
        >
          Semua ({list.length})
        </button>
        {(Object.keys(TYPE_INFO) as AssessmentType[]).map((t) => {
          const count = list.filter((a) => a.type === t).length;
          return (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              style={{
                padding: '8px 16px', borderRadius: 6, border: '1px solid var(--border)',
                background: activeTab === t ? 'var(--navy-900)' : 'white',
                color: activeTab === t ? 'white' : 'var(--ink-600)',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
              }}
            >
              {TYPE_INFO[t].icon} {TYPE_INFO[t].label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>📝</div>
          <div className={styles.emptyStateTitle}>Belum Ada Assesmen</div>
          <div className={styles.emptyStateText}>
            Guru belum membuat assesmen untuk kelas Anda.
          </div>
        </div>
      ) : (
        <div className={styles.cardGrid}>
          {filtered.map((a) => {
            const info = TYPE_INFO[a.type];
            const isExpired = a.deadline && new Date(a.deadline) < new Date();
            const isDone = a.hasSubmitted;
            return (
              <div key={a._id} className={styles.card}>
                <div className={styles.cardHeader}>
                  <div
                    className={styles.cardIcon}
                    style={{ background: `${info.color}15`, color: info.color }}
                  >
                    {info.icon}
                  </div>
                  <div className={styles.cardHeaderText}>
                    <div className={styles.cardTitle}>{a.title}</div>
                    <div className={styles.cardSubtitle}>
                      {info.label} • {a.teacher?.username}
                    </div>
                  </div>
                </div>
                <div className={styles.cardBody}>
                  {a.description && (
                    <div className={styles.cardDescription}>{a.description}</div>
                  )}
                  {a.type === 'UJIAN' && a.startTime && a.endTime ? (
                    <div className={styles.metaItem}>
                      🕐 {new Date(a.startTime).toLocaleString('id-ID', {
                        dateStyle: 'short', timeStyle: 'short',
                      })} — {new Date(a.endTime).toLocaleString('id-ID', {
                        dateStyle: 'short', timeStyle: 'short',
                      })}
                    </div>
                  ) : a.deadline ? (
                    <div className={styles.metaItem}>
                      📅 Deadline: {new Date(a.deadline).toLocaleString('id-ID', {
                        dateStyle: 'short', timeStyle: 'short',
                      })}
                    </div>
                  ) : null}

                  {a.questions && a.questions.length > 0 && (
                    <div className={styles.metaItem}>
                      ❓ {a.questions.length} soal
                    </div>
                  )}
                </div>
                <div className={styles.cardFooter}>
                  {isDone ? (
                    <>
                      <span className={`${styles.badge} ${styles.badgeDone}`}>✓ Selesai</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--ink-400)' }}>
                        Sudah dikumpulkan
                      </span>
                    </>
                  ) : isExpired ? (
                    <span className={`${styles.badge} ${styles.badgeLate}`}>Terlambat</span>
                  ) : (
                    <button className={styles.btnPrimary} onClick={() => openDetail(a)}>
                      {a.type === 'TUGAS' || a.type === 'PROJECT' ? 'Upload' : 'Kerjakan'} →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL KERJAKAN */}
      {detail && (
        <div className={styles.modalOverlay} onClick={() => setDetail(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>{TYPE_INFO[detail.type].icon} {detail.title}</h2>
            <div className={styles.modalInfo}>
              <span>{TYPE_INFO[detail.type].label}</span>
              <span>•</span>
              <span>Guru: {detail.teacher?.username}</span>
              {detail.questions.length > 0 && (
                <>
                  <span>•</span>
                  <span>{detail.questions.length} soal</span>
                </>
              )}
              <span>•</span>
              <span>Nilai maks: {detail.maxScore}</span>
            </div>

            {detail.description && (
              <div style={{
                padding: '12px 14px', background: '#f8f9fc', borderRadius: 8,
                marginBottom: 16, fontSize: '0.88rem', color: 'var(--ink-600)',
                lineHeight: 1.55,
              }}>
                {detail.description}
              </div>
            )}

            {detail.fileUrl && (
              <div style={{ marginBottom: 16 }}>
                <a href={detail.fileUrl} target="_blank" rel="noopener" className={styles.btnSecondary}>
                  📎 Lihat Lampiran: {detail.fileName}
                </a>
              </div>
            )}

            {detail.questions.map((q, qi) => {
              const ans = answers.find((a) => a.questionId === q._id);
              return (
                <div key={q._id} className={styles.questionItem}>
                  <div className={styles.questionHeader}>
                    <span>Soal #{qi + 1} ({q.type === 'PG' ? 'Pilihan Ganda' : 'Essai'})</span>
                    <span>Poin: {q.points}</span>
                  </div>
                  <div className={styles.questionText}>{q.question}</div>

                  {q.type === 'PG' && q.options && (
                    <div>
                      {q.options.map((opt, oi) => (
                        <label
                          key={oi}
                          className={`${styles.optionItem} ${
                            ans?.selectedOption === oi ? styles.optionSelected : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${q._id}`}
                            checked={ans?.selectedOption === oi}
                            onChange={() => updateAnswer(q._id, { selectedOption: oi })}
                          />
                          <span className={styles.optionLabel}>
                            {String.fromCharCode(65 + oi)}.
                          </span>
                          <span className={styles.optionText}>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.type === 'ESSAY' && (
                    <textarea
                      className={styles.essayInput}
                      value={ans?.answer || ''}
                      onChange={(e) => updateAnswer(q._id, { answer: e.target.value })}
                      placeholder="Tulis jawaban Anda..."
                    />
                  )}
                </div>
              );
            })}

            {(detail.type === 'TUGAS' || detail.type === 'PROJECT') && (
              <div style={{ marginTop: 16 }}>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6 }}>
                  Upload File {detail.type === 'TUGAS' ? 'Tugas' : 'Project'} (PDF/DOC/ZIP)
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.zip,.rar"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
            )}

            <div className={styles.modalActions}>
              <button className={styles.btnSecondary} onClick={() => setDetail(null)}>
                Batal
              </button>
              <button
                className={styles.btnPrimary}
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Mengirim...' : 'Kumpulkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}