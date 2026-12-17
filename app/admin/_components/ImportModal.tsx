// app/admin/_components/ImportModal.tsx
'use client';

import { useState } from 'react';
import { parseCSV, downloadCSV } from '@/lib/csv';
import styles from '../admin-pages.module.css';

interface ImportModalProps {
  title: string;                    // "Import Siswa"
  description: string;              // instruksi singkat
  templateHeaders: string[];        // ["username", "email", ...]
  templateExample: Record<string, string>;  // contoh baris
  onImport: (rows: Record<string, string>[]) => Promise<any>;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportModal({
  title,
  description,
  templateHeaders,
  templateExample,
  onImport,
  onClose,
  onSuccess,
}: ImportModalProps) {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError('');
    setResult(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = String(ev.target?.result || '');
        const parsed = parseCSV(text);
        if (parsed.length === 0) {
          setError('File CSV kosong atau format salah');
          setRows([]);
          return;
        }
        // Validasi header
        const first = parsed[0];
        const missing = templateHeaders.filter((h) => !(h in first));
        if (missing.length > 0 && missing[0] !== undefined) {
          // toleransi: header mungkin tidak persis sama, abaikan
        }
        setRows(parsed);
      } catch (err: any) {
        setError('Gagal membaca file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const csv = downloadCSVFromRows(templateHeaders, templateExample);
    downloadCSV(`template-${title.toLowerCase().replace(/\s+/g, '-')}.csv`, csv);
  };

  const handleSubmit = async () => {
    if (rows.length === 0) return;
    setLoading(true);
    setError('');
    try {
      const res = await onImport(rows);
      setResult(res);
      if (res.success && res.data?.success > 0) {
        onSuccess();
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 640 }}
      >
        <h2>{title}</h2>

        <div className={styles.importInfo}>
          <p>{description}</p>
          <button
            type="button"
            className={styles.templateBtn}
            onClick={handleDownloadTemplate}
          >
             Download Template CSV
          </button>
        </div>

        {/* File picker */}
        <div className={styles.importFileBox}>
          <input
            id="csv-upload"
            type="file"
            accept=".csv"
            onChange={handleFile}
            style={{ display: 'none' }}
          />
          <label htmlFor="csv-upload" className={styles.importFileLabel}>
            <span className={styles.importFileIcon}>📁</span>
            <span className={styles.importFileText}>
              {fileName || 'Klik untuk pilih file CSV'}
            </span>
          </label>
        </div>

        {/* Preview */}
        {rows.length > 0 && !result && (
          <div className={styles.importPreview}>
            <div className={styles.importPreviewHeader}>
              Preview — {rows.length} baris terdeteksi
            </div>
            <div className={styles.importPreviewTable}>
              <table>
                <thead>
                  <tr>
                    {templateHeaders.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((r, i) => (
                    <tr key={i}>
                      {templateHeaders.map((h) => (
                        <td key={h}>{r[h] || '-'}</td>
                      ))}
                    </tr>
                  ))}
                  {rows.length > 5 && (
                    <tr>
                      <td colSpan={templateHeaders.length} className={styles.importMore}>
                        ... dan {rows.length - 5} baris lagi
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Hasil Import */}
        {result && (
          <div className={styles.importResult}>
            <div className={styles.importResultSuccess}>
              ✅ Berhasil: <strong>{result.data.success}</strong>
            </div>
            {result.data.failed > 0 && (
              <>
                <div className={styles.importResultFailed}>
                  ❌ Gagal: <strong>{result.data.failed}</strong>
                </div>
                <div className={styles.importErrors}>
                  {result.data.errors.slice(0, 10).map((e: any, i: number) => (
                    <div key={i} className={styles.importErrorItem}>
                      Baris {e.row} ({e.username || e.name || e.info}): {e.message}
                    </div>
                  ))}
                  {result.data.errors.length > 10 && (
                    <div className={styles.importErrorItem}>
                      ... dan {result.data.errors.length - 10} error lagi
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {error && <div className={styles.importError}>{error}</div>}

        <div className={styles.modalActions}>
          <button type="button" className={styles.modalCancel} onClick={onClose}>
            {result ? 'Tutup' : 'Batal'}
          </button>
          {!result && rows.length > 0 && (
            <button
              type="button"
              className={styles.modalSubmit}
              disabled={loading}
              onClick={handleSubmit}
            >
              {loading ? 'Mengimpor...' : `Import ${rows.length} Data`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function downloadCSVFromRows(headers: string[], example: Record<string, string>): string {
  const escape = (v: string) => (v?.includes(',') ? `"${v}"` : v || '');
  const headerLine = headers.join(',');
  const exampleLine = headers.map((h) => escape(example[h] || '')).join(',');
  return [headerLine, exampleLine].join('\n');
}