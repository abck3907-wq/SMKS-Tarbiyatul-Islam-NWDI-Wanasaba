import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  Camera,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  Shuffle,
  Unlock,
} from 'lucide-react';
import type {
  CbtAttempt,
  CbtExam,
  CbtQuestion,
  CbtSubTab,
  NotificationLog,
  QuestionDifficulty,
  RoleType,
  SchoolDatabaseState,
} from '../types/school';
import {
  calculateItemDifficulty,
  gradeCbtSubmission,
  shuffleWithSeed,
} from '../utils/schoolLogic';
import { exportRowsToExcel, exportTableToPdf } from '../utils/exportUtils';
import { FaceVerifyModal } from './FaceVerifyModal';

interface CbtViewProps {
  state: SchoolDatabaseState;
  activeRole: RoleType;
  activeTab: CbtSubTab;
  onTabChange: (tab: CbtSubTab) => void;
  onAddQuestion: (q: CbtQuestion) => void;
  onAddExam: (ex: CbtExam) => void;
  onUpsertAttempt: (attempt: CbtAttempt) => void;
  onToggleLockAttempt: (attemptId: string, locked: boolean) => void;
  onAddNotification: (log: NotificationLog) => void;
  onNotify: (msg: string) => void;
}

export const CbtView: React.FC<CbtViewProps> = ({
  state,
  activeRole,
  activeTab: tab,
  onTabChange,
  onAddQuestion,
  onAddExam,
  onUpsertAttempt,
  onToggleLockAttempt,
  onAddNotification,
  onNotify,
}) => {
  const [shuffleSeed, setShuffleSeed] = useState(11);

  // Student Exam Runner
  const [pendingExam, setPendingExam] = useState<CbtExam | null>(null);
  const [activeExam, setActiveExam] = useState<CbtExam | null>(null);
  const [showFaceCheck, setShowFaceCheck] = useState(false);
  const [examQuestions, setExamQuestions] = useState<CbtQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [tabViolations, setTabViolations] = useState(0);
  const [screenLocked, setScreenLocked] = useState(false);
  const [lastResult, setLastResult] = useState<{ score: number; earned: number; maxTotal: number } | null>(null);

  // Question Bank Form
  const [qForm, setQForm] = useState({
    subjectId: state.subjects[0]?.id ?? 'sub-1',
    difficulty: 'Sedang' as QuestionDifficulty,
    type: 'PG' as 'PG' | 'Esai',
    prompt: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    keywords: 'jaringan, server',
    maxScore: 25,
  });

  // Safe exam tab-switch & blur lock detector
  useEffect(() => {
    if (!activeExam || !activeExam.secureLockEnabled) return;
    const handleViolation = () => {
      if (document.hidden) {
        setTabViolations((c) => {
          const next = c + 1;
          if (next >= 1) {
            setScreenLocked(true);
          }
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', handleViolation);
    return () => document.removeEventListener('visibilitychange', handleViolation);
  }, [activeExam]);

  const startExamFlow = (exam: CbtExam) => {
    setLastResult(null);
    setPendingExam(exam);
    if (exam.requireFaceVerify) {
      setShowFaceCheck(true);
    } else {
      beginExam(exam);
    }
  };

  const beginExam = (exam: CbtExam) => {
    const related = state.questions.filter((q) => q.subjectId === exam.subjectId);
    const pool = related.length ? related : state.questions;
    const ordered = exam.randomizeQuestions ? shuffleWithSeed(pool, Date.now() % 10000) : pool;
    setExamQuestions(ordered);
    setAnswers({});
    setTabViolations(0);
    setScreenLocked(false);
    setActiveExam(exam);
    setPendingExam(null);
    onTabChange('ujian_siswa');
    onNotify(`Ujian "${exam.title}" dimulai dalam mode aman.`);
  };

  const handleSubmitExam = () => {
    if (!activeExam) return;
    const res = gradeCbtSubmission(examQuestions, answers);
    setLastResult(res);
    const student = state.students[0];
    onUpsertAttempt({
      id: `atp-live-${activeExam.id}`,
      examId: activeExam.id,
      examTitle: activeExam.title,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      startedAt: new Date().toTimeString().slice(0, 5),
      faceVerified: true,
      tabSwitchCount: tabViolations,
      locked: false,
      progress: 100,
      score: res.score,
      status: 'Selesai',
      answers,
    });
    setActiveExam(null);
    setScreenLocked(false);
    onNotify(`Ujian selesai dinilai otomatis! Skor Anda: ${res.score}/100.`);
  };

  const handleAddQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qForm.prompt.trim()) return;
    const sub = state.subjects.find((s) => s.id === qForm.subjectId) ?? state.subjects[0];
    onAddQuestion({
      id: `q-${Date.now()}`,
      subjectId: sub.id,
      subjectName: sub.name,
      difficulty: qForm.difficulty,
      type: qForm.type,
      prompt: qForm.prompt,
      options: qForm.type === 'PG' ? [qForm.opt0 || 'A', qForm.opt1 || 'B', qForm.opt2 || 'C', qForm.opt3 || 'D'] : undefined,
      correctIndex: qForm.type === 'PG' ? Number(qForm.correctIndex) : undefined,
      keywords:
        qForm.type === 'Esai'
          ? qForm.keywords
              .split(',')
              .map((k) => k.trim())
              .filter(Boolean)
          : undefined,
      maxScore: Number(qForm.maxScore) || 25,
    });
    setQForm({ ...qForm, prompt: '', opt0: '', opt1: '', opt2: '', opt3: '' });
    onNotify('Soal baru berhasil ditambahkan ke bank soal.');
  };

  const handleSendExamReminder = (exam: CbtExam) => {
    onAddNotification({
      id: `nt-ex-${Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      channel: 'Aplikasi',
      recipientName: `Seluruh Siswa ${exam.className}`,
      recipientPhone: '-',
      category: 'Jadwal Ujian',
      message: `Pengingat CBT: ${exam.title} dijadwalkan ${exam.date} pukul ${exam.startTime} WITA. Wajib verifikasi wajah.`,
      status: 'Terkirim',
    });
    onNotify(`Notifikasi jadwal ujian "${exam.title}" dikirim ke siswa ${exam.className}.`);
  };

  const handleCreateQuickExam = () => {
    const sub = state.subjects[0];
    onAddExam({
      id: `ex-${Date.now()}`,
      title: `Kuis Harian — ${sub.name}`,
      subjectId: sub.id,
      subjectName: sub.name,
      className: 'XI TKJ 1',
      date: new Date().toISOString().slice(0, 10),
      startTime: '10:00',
      durationMinutes: 45,
      questionCount: state.questions.length,
      randomizeQuestions: true,
      requireFaceVerify: true,
      secureLockEnabled: true,
      status: 'Akan Datang',
      teacherName: sub.teacherName,
    });
    onNotify('Jadwal ujian CBT baru berhasil dibuat.');
  };

  const analyticsBySubject = state.subjects.map((sub) => {
    const subGrades = state.grades.filter((g) => g.subjectId === sub.id);
    const avg = subGrades.length
      ? Math.round((subGrades.reduce((s, g) => s + g.finalScore, 0) / subGrades.length) * 10) / 10
      : 78;
    return { subject: sub.code, rataRata: avg, kkm: sub.kkm };
  });

  const itemAnalysis = state.questions.map((q, idx) => {
    const total = 30;
    const correct = q.difficulty === 'Mudah' ? 25 : q.difficulty === 'Sedang' ? 17 : 8 + (idx % 3);
    const diff = calculateItemDifficulty(correct, total);
    return { ...q, total, correct, ...diff };
  });

  const shuffledPreview = shuffleWithSeed(state.questions, shuffleSeed);

  return (
    <div className="space-y-5">
      {/* DASBOR CBT GURU */}
      {tab === 'dasbor' && !activeExam && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Total Bank Soal</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {state.questions.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Pilihan Ganda & Esai</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Jadwal Ujian</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-emerald-800 mt-1">
                {state.exams.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Verifikasi wajah aktif</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Peserta Terpantau</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {state.attempts.length}
              </p>
              <p className="text-xs text-amber-700 mt-1">
                {state.attempts.filter((a) => a.locked).length} layar terkunci
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Nilai Rata-Rata</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-emerald-800 mt-1">
                95
              </p>
              <p className="text-xs text-slate-500 mt-1">Penilaian otomatis aktif</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Daftar Sesi Ujian CBT</h2>
              <button
                type="button"
                onClick={handleCreateQuickExam}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Buat Sesi Ujian
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {state.exams.map((ex) => (
                <div key={ex.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-emerald-800">
                      {ex.status} · {ex.className} · {ex.date} {ex.startTime} WITA
                    </p>
                    <h3 className="text-base font-bold text-slate-900">{ex.title}</h3>
                    <p className="text-xs text-slate-500">
                      Durasi {ex.durationMinutes} menit · Acak soal: {ex.randomizeQuestions ? 'Ya' : 'Tidak'} · Kunci layar aman: {ex.secureLockEnabled ? 'Aktif' : 'Nonaktif'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSendExamReminder(ex)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" /> Kirim Pengingat
                    </button>
                    <button
                      type="button"
                      onClick={() => startExamFlow(ex)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" /> Uji Ujian
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BANK SOAL & ACAK OTOMATIS */}
      {tab === 'bank' && !activeExam && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddQuestionSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Tambah Soal Baru (PG / Esai Otomatis)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={qForm.subjectId}
                onChange={(e) => setQForm({ ...qForm, subjectId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={qForm.type}
                onChange={(e) => setQForm({ ...qForm, type: e.target.value as 'PG' | 'Esai' })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="PG">Pilihan Ganda</option>
                <option value="Esai">Esai (Rubrik Kata Kunci)</option>
              </select>
              <select
                value={qForm.difficulty}
                onChange={(e) =>
                  setQForm({ ...qForm, difficulty: e.target.value as QuestionDifficulty })
                }
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="Mudah">Tingkat: Mudah</option>
                <option value="Sedang">Tingkat: Sedang</option>
                <option value="Sulit">Tingkat: Sulit</option>
              </select>
              <input
                type="number"
                min={5}
                max={100}
                value={qForm.maxScore}
                onChange={(e) => setQForm({ ...qForm, maxScore: Number(e.target.value) })}
                placeholder="Bobot skor"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
              <textarea
                required
                rows={2}
                placeholder="Tulis pertanyaan soal..."
                value={qForm.prompt}
                onChange={(e) => setQForm({ ...qForm, prompt: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2 lg:col-span-4"
              />
              {qForm.type === 'PG' ? (
                <>
                  <input type="text" placeholder="Opsi A" value={qForm.opt0} onChange={(e) => setQForm({ ...qForm, opt0: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  <input type="text" placeholder="Opsi B" value={qForm.opt1} onChange={(e) => setQForm({ ...qForm, opt1: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  <input type="text" placeholder="Opsi C" value={qForm.opt2} onChange={(e) => setQForm({ ...qForm, opt2: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  <input type="text" placeholder="Opsi D" value={qForm.opt3} onChange={(e) => setQForm({ ...qForm, opt3: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  <select
                    value={qForm.correctIndex}
                    onChange={(e) => setQForm({ ...qForm, correctIndex: Number(e.target.value) })}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                  >
                    <option value={0}>Kunci Jawaban: A</option>
                    <option value={1}>Kunci Jawaban: B</option>
                    <option value={2}>Kunci Jawaban: C</option>
                    <option value={3}>Kunci Jawaban: D</option>
                  </select>
                </>
              ) : (
                <input
                  type="text"
                  placeholder="Kata kunci penilaian otomatis (pisahkan dengan koma)"
                  value={qForm.keywords}
                  onChange={(e) => setQForm({ ...qForm, keywords: e.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-3"
                />
              )}
              <button
                type="submit"
                className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                Simpan Soal
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Daftar Bank Soal (Urutan Acak Seed #{shuffleSeed})
              </h3>
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 17)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-emerald-700" /> Acak Ulang Soal
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {shuffledPreview.map((q, i) => (
                <div key={q.id} className="p-5 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500">
                    Soal {i + 1} · {q.subjectName} · {q.type} ·{' '}
                    <span
                      className={
                        q.difficulty === 'Sulit'
                          ? 'text-red-700'
                          : q.difficulty === 'Sedang'
                          ? 'text-amber-700'
                          : 'text-emerald-800'
                      }
                    >
                      {q.difficulty}
                    </span>{' '}
                    · Bobot {q.maxScore}
                  </p>
                  <p className="text-sm font-medium text-slate-900">{q.prompt}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODE UJIAN AMAN SISWA */}
      {tab === 'ujian_siswa' && !activeExam && (
        <div className="space-y-5">
          {lastResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-1">
              <p className="text-xs font-semibold text-emerald-800">Hasil Penilaian Otomatis CBT</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-emerald-950">
                Skor Akhir: {lastResult.score} / 100
              </p>
              <p className="text-xs text-emerald-800">
                Perolehan poin {lastResult.earned} dari {lastResult.maxTotal} (Pilihan Ganda & Rubrik Esai).
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.exams.map((ex) => (
              <div key={ex.id} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-emerald-800">
                    {ex.subjectName} · {ex.date} · {ex.startTime} WITA
                  </p>
                  <h3 className="text-lg font-bold text-slate-900">{ex.title}</h3>
                  <p className="text-xs text-slate-600">
                    Durasi {ex.durationMinutes} menit · Wajib verifikasi wajah & layar ujian terkunci.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startExamFlow(ex)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer w-full min-h-[44px]"
                >
                  <Camera className="w-4 h-4" /> Verifikasi Wajah & Mulai Ujian
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE SECURE EXAM RUNNER */}
      {activeExam && (
        <div className="space-y-5 relative">
          <div className="rounded-xl border border-emerald-700/30 bg-emerald-950 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-emerald-200">
                Mode Ujian Aman Aktif · Kunci Layar Otomatis
              </p>
              <h2 className="text-lg font-bold">{activeExam.title}</h2>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="font-mono tabular-nums">
                Pelanggaran pindah tab: {tabViolations}
              </span>
              <button
                type="button"
                onClick={() => setScreenLocked(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 font-semibold cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" /> Uji Kunci Layar
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {examQuestions.map((q, idx) => (
              <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <p className="text-xs font-semibold text-slate-500">
                  Pertanyaan {idx + 1} · {q.type} · Bobot {q.maxScore}
                </p>
                <p className="text-sm sm:text-base font-semibold text-slate-900">{q.prompt}</p>
                {q.type === 'PG' && q.options ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer min-h-[42px] ${
                          answers[q.id] === optIdx
                            ? 'bg-emerald-50 border-emerald-700 text-emerald-950 font-semibold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="font-mono mr-2 font-bold">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    placeholder="Tulis jawaban esai Anda di sini..."
                    value={String(answers[q.id] ?? '')}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={handleSubmitExam}
              className="rounded-lg bg-emerald-800 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer min-h-[44px]"
            >
              Kumpulkan & Nilai Otomatis
            </button>
          </div>

          {screenLocked && (
            <div
              className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-6"
              role="dialog"
              aria-modal="true"
            >
              <div className="max-w-md w-full rounded-xl bg-white p-6 text-center space-y-4">
                <Lock className="w-10 h-10 text-red-700 mx-auto" />
                <h3 className="text-lg font-bold text-slate-900">Layar Ujian Terkunci Otomatis</h3>
                <p className="text-sm text-slate-600">
                  Sistem mendeteksi perpindahan tab atau aplikasi lain saat ujian berlangsung.
                  Aktivitas ini tercatat pada dasbor pengawas real-time.
                </p>
                <button
                  type="button"
                  onClick={() => setScreenLocked(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer w-full"
                >
                  <Unlock className="w-4 h-4" /> Buka Kunci & Lanjutkan (Konfirmasi Pengawas)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PENGAWASAN REAL-TIME */}
      {tab === 'pengawas' && !activeExam && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pengawasan Ujian CBT Real-Time</h2>
              <p className="text-xs text-slate-500">Pantau progres siswa, verifikasi wajah, serta pelanggaran pindah tab.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  exportRowsToExcel(
                    'laporan-nilai-cbt',
                    'Hasil CBT',
                    state.attempts.map((a) => ({
                      Siswa: a.studentName,
                      Kelas: a.className,
                      Ujian: a.examTitle,
                      Status: a.status,
                      Progres: a.progress,
                      Pindah_Tab: a.tabSwitchCount,
                      Nilai: a.score ?? '-',
                    })),
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" /> Excel
              </button>
              <button
                type="button"
                onClick={() =>
                  exportTableToPdf({
                    filename: 'laporan-nilai-cbt',
                    title: 'Laporan Hasil & Pengawasan CBT',
                    subtitle: state.identity.name,
                    schoolName: state.identity.name,
                    columns: ['Siswa', 'Kelas', 'Mulai', 'Progres', 'Pindah Tab', 'Nilai', 'Status'],
                    rows: state.attempts.map((a) => [
                      a.studentName,
                      a.className,
                      a.startedAt,
                      `${a.progress}%`,
                      a.tabSwitchCount,
                      a.score ?? '-',
                      a.status,
                    ]),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Peserta</th>
                  <th className="px-4 py-3">Verifikasi Wajah</th>
                  <th className="px-4 py-3 text-right">Progres</th>
                  <th className="px-4 py-3 text-right">Pindah Tab</th>
                  <th className="px-4 py-3 text-right">Nilai</th>
                  <th className="px-4 py-3">Status & Kontrol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{a.studentName}</p>
                      <p className="text-xs text-slate-500">{a.className} · Mulai {a.startedAt}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-emerald-800">
                      {a.faceVerified ? 'Terverifikasi' : 'Belum'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{a.progress}%</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                      <span className={a.tabSwitchCount > 0 ? 'text-red-700' : 'text-slate-700'}>
                        {a.tabSwitchCount}x
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold">
                      {a.score ?? '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-semibold ${
                            a.locked
                              ? 'text-red-700'
                              : a.status === 'Selesai'
                              ? 'text-emerald-800'
                              : 'text-amber-700'
                          }`}
                        >
                          {a.status}
                        </span>
                        {a.status !== 'Selesai' && (
                          <button
                            type="button"
                            onClick={() => {
                              onToggleLockAttempt(a.id, !a.locked);
                              onNotify(
                                a.locked
                                  ? `Layar ujian ${a.studentName} dibuka kembali.`
                                  : `Layar ujian ${a.studentName} dikunci oleh pengawas.`,
                              );
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {a.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                            {a.locked ? 'Buka' : 'Kunci'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ANALITIK & TINGKAT KESULITAN */}
      {tab === 'analitik' && !activeExam && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Analitik Nilai & Pemahaman Siswa per Mata Pelajaran
            </h2>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsBySubject} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="subject" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Bar dataKey="rataRata" name="Rata-rata Nilai" fill="#065f46" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="kkm" name="Standar KKM" fill="#b45309" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Analisis Butir Soal Otomatis</h3>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Pertanyaan</th>
                  <th className="px-4 py-3 text-right">Benar / Peserta</th>
                  <th className="px-4 py-3 text-right">Indeks (P)</th>
                  <th className="px-4 py-3">Kategori Kesulitan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itemAnalysis.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900 max-w-md">{item.prompt}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {item.correct}/{item.total}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                      {item.index.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold">
                      <span
                        className={
                          item.label === 'Sulit'
                            ? 'text-red-700'
                            : item.label === 'Sedang'
                            ? 'text-amber-700'
                            : 'text-emerald-800'
                        }
                      >
                        {item.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showFaceCheck && pendingExam && (
        <FaceVerifyModal
          title="Verifikasi Wajah Sebelum Ujian"
          subtitle={`Identitas peserta untuk "${pendingExam.title}"`}
          onClose={() => {
            setShowFaceCheck(false);
            setPendingExam(null);
          }}
          onVerified={() => {
            setShowFaceCheck(false);
            beginExam(pendingExam);
          }}
        />
      )}
    </div>
  );
};
