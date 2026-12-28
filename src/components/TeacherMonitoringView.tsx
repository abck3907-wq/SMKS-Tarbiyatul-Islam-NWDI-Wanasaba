import React, { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Plus } from 'lucide-react';
import type {
  CounselingNote,
  LessonJournal,
  MonitoringGuruSubTab,
  SchoolDatabaseState,
  Teacher,
} from '../types/school';
import { calculateViolationPoints, getWarningLetterLevel } from '../utils/schoolLogic';
import { exportRowsToExcel } from '../utils/exportUtils';
import { SCHOOL_ASSETS } from '../data/seedData';

interface TeacherMonitoringViewProps {
  state: SchoolDatabaseState;
  activeTab: MonitoringGuruSubTab;
  onUpdateTeacherStatus: (teacherId: string, status: Teacher['todayStatus']) => void;
  onAddJournal: (journal: LessonJournal) => void;
  onApproveJournal: (journalId: string) => void;
  onAddCounseling?: (rec: CounselingNote) => void;
  onNotify: (msg: string) => void;
}

export const TeacherMonitoringView: React.FC<TeacherMonitoringViewProps> = ({
  state,
  activeTab: tab,
  onUpdateTeacherStatus,
  onAddJournal,
  onApproveJournal,
  onAddCounseling,
  onNotify,
}) => {
  const [journalForm, setJournalForm] = useState({
    teacherId: state.teachers[0]?.id ?? 't-1',
    classId: state.classes[1]?.id ?? state.classes[0]?.id ?? 'c-1',
    subjectName: state.subjects[0]?.name ?? 'Administrasi Sistem Jaringan',
    period: 'Jam 1–3',
    topic: '',
    activitySummary: '',
    presentCount: 28,
    absentCount: 2,
  });

  const [bkForm, setBkForm] = useState({
    studentId: state.students[0]?.id ?? 's-1',
    characterAspect: 'Kedisiplinan' as CounselingNote['characterAspect'],
    summary: '',
    followUp: '',
  });

  const handleSubmitJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!journalForm.topic.trim()) return;
    const teacher = state.teachers.find((t) => t.id === journalForm.teacherId) ?? state.teachers[0];
    const cls = state.classes.find((c) => c.id === journalForm.classId) ?? state.classes[0];
    onAddJournal({
      id: `jr-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      teacherId: teacher.id,
      teacherName: teacher.name,
      classId: cls.id,
      className: cls.name,
      subjectName: journalForm.subjectName,
      period: journalForm.period,
      topic: journalForm.topic,
      activitySummary: journalForm.activitySummary || 'Pembelajaran tatap muka dan latihan terstruktur.',
      presentCount: Number(journalForm.presentCount) || 0,
      absentCount: Number(journalForm.absentCount) || 0,
      status: 'Menunggu Verifikasi',
    });
    setJournalForm({ ...journalForm, topic: '', activitySummary: '' });
    onNotify('Jurnal mengajar harian digital berhasil dicatat.');
  };

  const bkTeacher =
    state.teachers.find(
      (t) =>
        t.subjectSpecialty.toLowerCase().includes('konseling') ||
        t.additionalTask.toLowerCase().includes('bk'),
    ) ?? state.teachers[0];

  const handleSubmitBk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bkForm.summary.trim() || !onAddCounseling) return;
    const student = state.students.find((s) => s.id === bkForm.studentId) ?? state.students[0];
    if (!student) return;
    onAddCounseling({
      id: `bk-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      characterAspect: bkForm.characterAspect,
      summary: bkForm.summary,
      followUp: bkForm.followUp || 'Pemantauan lanjutan bersama wali kelas & orang tua',
      counselorName: bkTeacher?.name ?? 'Guru BK',
    });
    setBkForm({ ...bkForm, summary: '', followUp: '' });
    onNotify(`Catatan bimbingan konseling untuk ${student.name} berhasil disimpan.`);
  };

  return (
    <div className="space-y-5">
      {/* WAKAKUR */}
      {tab === 'wakakur' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center gap-5">
            <img
              src={SCHOOL_ASSETS.teacherAvatar}
              alt="Wakil Kepala Kurikulum"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-emerald-800">Koordinator Kurikulum & Dapodik</p>
              <h2 className="text-lg font-bold text-slate-900">
                {state.teachers.find((t) => t.dapodikRole === 'Wakakur')?.name ?? 'Wakakur'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Memastikan beban mengajar minimal 24 JP per minggu, validasi perangkat ajar, jadwal
                pelajaran, dan persetujuan jurnal mengajar harian sesuai struktur Dapodik.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Guru Memenuhi ≥ 24 JP</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-emerald-800 mt-1">
                {state.teachers.filter((t) => t.teachingHours >= 24).length}/{state.teachers.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Validasi tunjangan profesi Dapodik</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Jurnal Menunggu Verifikasi</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-amber-700 mt-1">
                {state.journals.filter((j) => j.status === 'Menunggu Verifikasi').length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Siap ditinjau oleh Wakakur</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Total Mata Pelajaran Aktif</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {state.subjects.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Umum, Kejuruan & Muatan Lokal</p>
            </div>
          </div>
        </div>
      )}

      {/* WAKA KESISWAAN — Absensi & Kedisiplinan Guru Real-Time */}
      {tab === 'wakasis' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              Pemantauan Kedisiplinan & Absensi Harian Guru (Real-Time)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbarui kehadiran guru langsung dari halaman Waka Kesiswaan.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Nama Guru</th>
                  <th className="px-4 py-3">Jam Masuk</th>
                  <th className="px-4 py-3">Status Hari Ini</th>
                  <th className="px-4 py-3">Perbarui Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{t.name}</p>
                      <p className="text-xs text-slate-500">{t.dapodikRole} · {t.subjectSpecialty}</p>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                      {t.checkInTime || '-'} WITA
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          t.todayStatus === 'Hadir'
                            ? 'text-emerald-800'
                            : t.todayStatus === 'Terlambat'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }
                      >
                        {t.todayStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(['Hadir', 'Terlambat', 'Izin', 'Sakit'] as Teacher['todayStatus'][]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                onUpdateTeacherStatus(t.id, st);
                                onNotify(`Status ${t.name} diperbarui menjadi ${st}.`);
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                                t.todayStatus === st
                                  ? 'bg-emerald-800 text-white border-emerald-800'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {st}
                            </button>
                          ),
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

      {/* GURU BK — Bimbingan & Konseling */}
      {tab === 'guru_bk' && (() => {
        const flaggedStudents = state.students
          .map((s) => {
            const points = calculateViolationPoints(state.violations, s.id);
            return { student: s, points, sp: getWarningLetterLevel(points) };
          })
          .filter((item) => item.points > 0)
          .sort((a, b) => b.points - a.points);

        return (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center gap-5">
              <img
                src={SCHOOL_ASSETS.teacherAvatar}
                alt="Koordinator Guru BK"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-emerald-800">
                  Koordinator Bimbingan & Konseling (BK)
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {bkTeacher?.name ?? 'Guru BK'}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Mendampingi pembinaan karakter, penanganan siswa bermasalah, koordinasi Surat
                  Peringatan (SP) bersama Waka Kesiswaan, serta tindak lanjut dengan wali kelas dan orang tua.
                </p>
                {bkTeacher && (
                  <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                    {bkTeacher.additionalTask} · Kehadiran {bkTeacher.attendanceRate}% · Status hari ini:{' '}
                    <span className="font-semibold text-emerald-800">{bkTeacher.todayStatus}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Total Sesi Konseling</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-emerald-800 mt-1">
                  {state.counseling.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">Catatan bimbingan tercatat</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Siswa Perlu Pembinaan</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-amber-700 mt-1">
                  {flaggedStudents.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">Memiliki catatan poin pelanggaran</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Skor Kinerja Koordinator BK</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {bkTeacher?.performanceScore ?? 0}/100
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Beban mengajar {bkTeacher?.teachingHours ?? 0} JP/minggu
                </p>
              </div>
            </div>

            {onAddCounseling && (
              <form
                onSubmit={handleSubmitBk}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <h3 className="text-base font-bold text-slate-900">
                  Catat Sesi Bimbingan & Konseling
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <select
                    value={bkForm.studentId}
                    onChange={(e) => setBkForm({ ...bkForm, studentId: e.target.value })}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                  >
                    {state.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.className})
                      </option>
                    ))}
                  </select>
                  <select
                    value={bkForm.characterAspect}
                    onChange={(e) =>
                      setBkForm({
                        ...bkForm,
                        characterAspect: e.target.value as CounselingNote['characterAspect'],
                      })
                    }
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                  >
                    {['Kedisiplinan', 'Religius', 'Sosial', 'Akademik', 'Kemandirian'].map((asp) => (
                      <option key={asp} value={asp}>
                        {asp}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Ringkasan konseling"
                    value={bkForm.summary}
                    onChange={(e) => setBkForm({ ...bkForm, summary: e.target.value })}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Rencana tindak lanjut"
                    value={bkForm.followUp}
                    onChange={(e) => setBkForm({ ...bkForm, followUp: e.target.value })}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Simpan BK
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h3 className="text-base font-bold text-slate-900">
                    Riwayat Bimbingan & Konseling Terbaru
                  </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {state.counseling.length === 0 ? (
                    <p className="p-5 text-sm text-slate-500">Belum ada catatan konseling.</p>
                  ) : (
                    state.counseling.map((bk) => (
                      <div key={bk.id} className="p-5 space-y-1.5">
                        <p className="text-xs font-semibold text-emerald-800">
                          {bk.characterAspect} · {bk.date} · {bk.counselorName}
                        </p>
                        <h4 className="text-sm font-bold text-slate-900">
                          {bk.studentName} ({bk.className})
                        </h4>
                        <p className="text-sm text-slate-700">{bk.summary}</p>
                        <p className="text-xs text-slate-500">Tindak lanjut: {bk.followUp}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h3 className="text-base font-bold text-slate-900">
                    Siswa Perlu Tindak Lanjut BK
                  </h3>
                </div>
                {flaggedStudents.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">
                    Seluruh siswa berada dalam status aman tanpa poin pelanggaran.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {flaggedStudents.map(({ student, points, sp }) => (
                      <div key={student.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {student.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {student.className} · {sp.action}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-mono tabular-nums font-bold text-slate-900">
                            {points} poin
                          </p>
                          <p
                            className={`text-xs font-semibold ${
                              points >= 50
                                ? 'text-red-700'
                                : points >= 25
                                  ? 'text-amber-700'
                                  : 'text-emerald-800'
                            }`}
                          >
                            {sp.level}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* REKAP KINERJA GURU */}
      {tab === 'kinerja' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Rekap Kinerja Guru & Laporan Kehadiran</h2>
              <p className="text-xs text-slate-500">Evaluasi semester berdasarkan presensi, ketepatan waktu, dan jurnal.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  'rekap-kinerja-guru',
                  'Kinerja Guru',
                  state.teachers.map((t) => ({
                    Nama: t.name,
                    Kehadiran_Persen: t.attendanceRate,
                    Terlambat: t.lateCount,
                    JP: t.teachingHours,
                    Skor_Kinerja: t.performanceScore,
                  })),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" /> Ekspor Excel
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Guru</th>
                  <th className="px-4 py-3 text-right">Kehadiran</th>
                  <th className="px-4 py-3 text-right">Terlambat</th>
                  <th className="px-4 py-3 text-right">JP/Minggu</th>
                  <th className="px-4 py-3 text-right">Skor Kinerja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{t.name}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-800 font-semibold">
                      {t.attendanceRate}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{t.lateCount}x</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{t.teachingHours}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      {t.performanceScore}/100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* WALI KELAS & GURU WALI */}
      {tab === 'wali' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Wali Kelas (Tugas Tambahan)</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {state.classes.map((c) => (
                <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{c.homeroomTeacherName}</p>
                    <p className="text-xs text-slate-500">Wali Kelas {c.name} · {c.major}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-emerald-800">
                    {c.studentCount} siswa
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Guru Wali (Sesuai Tugas Dapodik)</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {state.teachers
                .filter((t) => t.dapodikRole === 'Guru Wali' || t.dapodikRole === 'Wali Kelas')
                .map((t) => (
                  <div key={t.id} className="px-5 py-3.5">
                    <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t.dapodikRole} · {t.additionalTask} · NUPTK {t.nuptk}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* AKTIVITAS & LAPORAN KELAS */}
      {tab === 'aktivitas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.journals.map((j) => (
            <div key={j.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-800">
                    {j.className} · {j.period} · {j.date}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{j.subjectName}</h3>
                </div>
                <span className={`text-xs font-semibold whitespace-nowrap ${j.status === 'Disetujui' ? 'text-emerald-800' : 'text-amber-700'}`}>
                  {j.status}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-800">{j.topic}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{j.activitySummary}</p>
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 tabular-nums">
                Pengajar: {j.teacherName} · Hadir {j.presentCount} · Tidak hadir {j.absentCount}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* REKAP ABSENSI SISWA PER JAM PELAJARAN */}
      {tab === 'absensi_jam' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Jam Pelajaran</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Mata Pelajaran</th>
                <th className="px-4 py-3">Siswa</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.attendance.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 tabular-nums text-xs text-slate-600">{a.date}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{a.period}</td>
                  <td className="px-4 py-3 text-slate-700">{a.className}</td>
                  <td className="px-4 py-3 text-slate-700">{a.subjectName}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{a.studentName}</td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <span className={a.status === 'Hadir' ? 'text-emerald-800' : a.status === 'Alpha' ? 'text-red-700' : 'text-amber-700'}>
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* JURNAL MENGAJAR HARIAN DIGITAL */}
      {tab === 'jurnal' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSubmitJournal}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Catat Jurnal Mengajar Harian Digital</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={journalForm.teacherId}
                onChange={(e) => setJournalForm({ ...journalForm, teacherId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {state.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                value={journalForm.classId}
                onChange={(e) => setJournalForm({ ...journalForm, classId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {state.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Mata Pelajaran"
                value={journalForm.subjectName}
                onChange={(e) => setJournalForm({ ...journalForm, subjectName: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Jam ke- (cth: Jam 1–3)"
                value={journalForm.period}
                onChange={(e) => setJournalForm({ ...journalForm, period: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Materi pokok / topik pembelajaran"
                value={journalForm.topic}
                onChange={(e) => setJournalForm({ ...journalForm, topic: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Ringkasan kegiatan & evaluasi"
                value={journalForm.activitySummary}
                onChange={(e) => setJournalForm({ ...journalForm, activitySummary: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Simpan Jurnal
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {state.journals.map((j) => (
              <div key={j.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-slate-500">
                    {j.date} · {j.className} · {j.period} · {j.teacherName}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900">
                    {j.subjectName} — {j.topic}
                  </h3>
                  <p className="text-xs text-slate-600">{j.activitySummary}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {j.status === 'Menunggu Verifikasi' ? (
                    <button
                      type="button"
                      onClick={() => {
                        onApproveJournal(j.id);
                        onNotify(`Jurnal ${j.subjectName} (${j.className}) telah disetujui.`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-800">Disetujui</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TUGAS GURU SESUAI DAPODIK */}
      {tab === 'dapodik' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Guru & NUPTK</th>
                <th className="px-4 py-3">Status Kepegawaian</th>
                <th className="px-4 py-3">Peran Dapodik</th>
                <th className="px-4 py-3">Tugas Tambahan</th>
                <th className="px-4 py-3 text-right">Beban JP</th>
                <th className="px-4 py-3">Validasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.teachers.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">NUPTK {t.nuptk || '-'}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{t.status}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{t.dapodikRole}</td>
                  <td className="px-4 py-3 text-slate-600">{t.additionalTask}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                    {t.teachingHours} JP
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <span className={t.teachingHours >= 24 ? 'text-emerald-800' : 'text-amber-700'}>
                      {t.teachingHours >= 24 ? 'Linier & Valid' : 'Kurang JP'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
