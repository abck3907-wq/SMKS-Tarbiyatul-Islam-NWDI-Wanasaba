import React, { useState } from 'react';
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
  Camera,
  Copy,
  Download,
  ExternalLink,
  Fingerprint,
  MessageSquare,
  Plus,
  Printer,
} from 'lucide-react';
import type {
  AchievementRecord,
  AttendanceRecord,
  AttendanceStatus,
  CounselingNote,
  DutySchedule,
  MonitoringSiswaSubTab,
  NotificationLog,
  RoleType,
  SchoolDatabaseState,
  ViolationRecord,
} from '../types/school';
import {
  buildWhatsAppUrl,
  calculateAttendanceStats,
  calculateViolationPoints,
  formatAbsenceWhatsAppMessage,
  getWarningLetterLevel,
} from '../utils/schoolLogic';
import { getRolePolicy } from '../utils/roleAccess';
import { exportTableToPdf } from '../utils/exportUtils';
import { FaceVerifyModal } from './FaceVerifyModal';

interface StudentMonitoringViewProps {
  state: SchoolDatabaseState;
  activeRole?: RoleType;
  activeTab: MonitoringSiswaSubTab;
  onRecordAttendance: (rec: AttendanceRecord) => void;
  onAddViolation: (rec: ViolationRecord) => void;
  onAddAchievement: (rec: AchievementRecord) => void;
  onAddCounseling: (rec: CounselingNote) => void;
  onAddDuty: (rec: DutySchedule) => void;
  onAddNotification: (log: NotificationLog) => void;
  onNotify: (msg: string) => void;
}

export const StudentMonitoringView: React.FC<StudentMonitoringViewProps> = ({
  state,
  activeRole = 'admin',
  activeTab: tab,
  onRecordAttendance,
  onAddViolation,
  onAddAchievement,
  onAddCounseling,
  onAddDuty,
  onAddNotification,
  onNotify,
}) => {
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [selectedBioStudent, setSelectedBioStudent] = useState(state.students[0]?.id ?? 's-1');

  const [violationForm, setViolationForm] = useState({
    studentId: state.students[0]?.id ?? 's-1',
    category: 'Ringan' as ViolationRecord['category'],
    description: '',
    points: 10,
  });

  const [achForm, setAchForm] = useState({
    studentId: state.students[0]?.id ?? 's-1',
    title: '',
    level: 'Kabupaten' as AchievementRecord['level'],
    award: '',
  });

  const [bkForm, setBkForm] = useState({
    studentId: state.students[0]?.id ?? 's-1',
    characterAspect: 'Kedisiplinan' as CounselingNote['characterAspect'],
    summary: '',
    followUp: '',
  });

  const [dutyForm, setDutyForm] = useState({
    day: 'Senin' as DutySchedule['day'],
    shift: 'Pagi' as DutySchedule['shift'],
    teacherName: state.teachers[0]?.name ?? '',
    area: '',
    notes: '',
  });

  const policy = getRolePolicy(activeRole);
  const homeroomClass = policy.homeroomClassName;
  const scopedStudents = homeroomClass
    ? state.students.filter((s) => s.className === homeroomClass)
    : state.students;
  const scopedAttendance = homeroomClass
    ? state.attendance.filter((a) => a.className === homeroomClass)
    : state.attendance;
  const scopedViolations = homeroomClass
    ? state.violations.filter((v) => v.className === homeroomClass)
    : state.violations;
  const scopedAchievements = homeroomClass
    ? state.achievements.filter((a) => a.className === homeroomClass)
    : state.achievements;
  const scopedCounseling = homeroomClass
    ? state.counseling.filter((c) => c.className === homeroomClass)
    : state.counseling;
  const scopedParentNames = new Set(scopedStudents.map((s) => s.parentName));
  const scopedNotifications = homeroomClass
    ? state.notifications.filter(
        (n) => scopedParentNames.has(n.recipientName) || n.message.includes(homeroomClass),
      )
    : state.notifications;

  const resolveScopedStudentId = (id: string) =>
    scopedStudents.some((s) => s.id === id) ? id : (scopedStudents[0]?.id ?? '');

  const stats = calculateAttendanceStats(scopedAttendance);
  const today = new Date().toISOString().slice(0, 10);

  const chartData = [
    { name: 'Hadir', jumlah: stats.hadir },
    { name: 'Terlambat', jumlah: stats.terlambat },
    { name: 'Izin', jumlah: stats.izin },
    { name: 'Sakit', jumlah: stats.sakit },
    { name: 'Alpha', jumlah: stats.alpha },
  ];

  const handleQuickAttendance = (studentId: string, status: AttendanceStatus) => {
    const s = state.students.find((st) => st.id === studentId);
    if (!s) return;
    onRecordAttendance({
      id: `att-${studentId}-${today}-${Date.now()}`,
      date: today,
      period: 'Harian',
      studentId: s.id,
      studentName: s.name,
      classId: s.classId,
      className: s.className,
      subjectName: 'Presensi Harian',
      status,
      source: 'Manual',
    });

    if (status === 'Alpha' || status === 'Sakit' || status === 'Izin') {
      const msg = formatAbsenceWhatsAppMessage(
        state.identity.name,
        s.parentName,
        s.name,
        s.className,
        today,
        status,
      );
      onAddNotification({
        id: `nt-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        channel: 'WhatsApp',
        recipientName: s.parentName,
        recipientPhone: s.parentPhone,
        category: 'Absensi',
        message: msg,
        status: 'Siap Kirim',
      });
      onNotify(`Presensi ${s.name}: ${status}. Pesan WA otomatis disiapkan untuk ${s.parentName}.`);
    } else {
      onNotify(`Presensi ${s.name}: ${status}.`);
    }
  };

  const handleAddViolationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!violationForm.description.trim()) return;
    const targetId = resolveScopedStudentId(violationForm.studentId);
    const s = scopedStudents.find((st) => st.id === targetId);
    if (!s) return;
    const pts = Number(violationForm.points) || 5;
    onAddViolation({
      id: `v-${Date.now()}`,
      date: today,
      studentId: s.id,
      studentName: s.name,
      className: s.className,
      category: violationForm.category,
      description: violationForm.description,
      points: pts,
      reportedBy: 'Guru Piket / Wakasis',
    });
    const newTotal = calculateViolationPoints(scopedViolations, s.id) + pts;
    const sp = getWarningLetterLevel(newTotal);
    setViolationForm({ ...violationForm, description: '' });
    onNotify(`Pelanggaran tercatat (+${pts} poin). Akumulasi ${s.name}: ${newTotal} poin (${sp.level}).`);
  };

  const handleAddAchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!achForm.title.trim()) return;
    const targetId = resolveScopedStudentId(achForm.studentId);
    const s = scopedStudents.find((st) => st.id === targetId);
    if (!s) return;
    onAddAchievement({
      id: `ach-${Date.now()}`,
      date: today,
      studentId: s.id,
      studentName: s.name,
      className: s.className,
      title: achForm.title,
      level: achForm.level,
      award: achForm.award || 'Piagam Penghargaan',
    });
    setAchForm({ ...achForm, title: '', award: '' });
    onNotify('Prestasi siswa berhasil ditambahkan.');
  };

  const handleAddBkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bkForm.summary.trim()) return;
    const targetId = resolveScopedStudentId(bkForm.studentId);
    const s = scopedStudents.find((st) => st.id === targetId);
    if (!s) return;
    onAddCounseling({
      id: `bk-${Date.now()}`,
      date: today,
      studentId: s.id,
      studentName: s.name,
      className: s.className,
      characterAspect: bkForm.characterAspect,
      summary: bkForm.summary,
      followUp: bkForm.followUp || 'Evaluasi berkala wali kelas & BK',
      counselorName: 'Baiq Marlina, S.Psi.',
    });
    setBkForm({ ...bkForm, summary: '', followUp: '' });
    onNotify('Catatan bimbingan konseling berhasil disimpan.');
  };

  const handleAddDutySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dutyForm.area.trim()) return;
    onAddDuty({
      id: `d-${Date.now()}`,
      ...dutyForm,
    });
    setDutyForm({ ...dutyForm, area: '', notes: '' });
    onNotify('Jadwal piket guru berhasil ditambahkan.');
  };

  return (
    <div className="space-y-5">
      {homeroomClass && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs font-medium text-emerald-900">
          Cakupan Wali Kelas: <span className="font-bold">{homeroomClass}</span> — menampilkan keadaan kelas dan data anak didik binaan ({scopedStudents.length} siswa).
        </div>
      )}
      {/* ABSENSI & STATISTIK HARIAN */}
      {tab === 'absensi' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Statistik Kehadiran Real-Time</h2>
                  <p className="text-xs text-slate-500">Rekap harian & semester aktif ({stats.attendanceRate}% hadir)</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Cetak
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportTableToPdf({
                        filename: 'laporan-absensi-wali-kelas',
                        title: 'Laporan Absensi & Pelanggaran Wali Kelas',
                        subtitle: `Dicetak ${today} · ${state.identity.academicYear}`,
                        schoolName: state.identity.name,
                        columns: ['Tanggal', 'Siswa', 'Kelas', 'Status', 'Sumber'],
                        rows: scopedAttendance.map((a) => [
                          a.date,
                          a.studentName,
                          a.className,
                          a.status,
                          a.source,
                        ]),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF Wali
                  </button>
                </div>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                    <Bar dataKey="jumlah" name="Jumlah" fill="#065f46" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-base font-bold text-slate-900">Rekap Ketidakhadiran Bulan & Semester</h3>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Total Kehadiran (Hadir + Terlambat)</span>
                  <span className="font-mono tabular-nums font-bold text-emerald-800">
                    {stats.hadir + stats.terlambat}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Sakit (S)</span>
                  <span className="font-mono tabular-nums font-semibold">{stats.sakit}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Izin (I)</span>
                  <span className="font-mono tabular-nums font-semibold">{stats.izin}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Tanpa Keterangan (Alpha)</span>
                  <span className="font-mono tabular-nums font-bold text-red-700">{stats.alpha}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-600">Persentase Kehadiran</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {stats.attendanceRate}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Input Absensi Harian Cepat</h3>
              <p className="text-xs text-slate-500">
                Status Alpha, Izin, atau Sakit otomatis menyiapkan notifikasi WhatsApp untuk orang tua.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Siswa</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Catat Kehadiran ({today})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scopedStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500">Wali: {s.parentName}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{s.className}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpha'] as AttendanceStatus[]).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleQuickAttendance(s.id, st)}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border cursor-pointer min-h-[34px] ${
                                  st === 'Alpha'
                                    ? 'border-red-200 text-red-700 hover:bg-red-50'
                                    : st === 'Hadir'
                                    ? 'border-emerald-700/25 text-emerald-800 hover:bg-emerald-50'
                                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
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
        </div>
      )}

      {/* PELANGGARAN & SURAT PERINGATAN OTOMATIS */}
      {tab === 'pelanggaran' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddViolationSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Catat Pelanggaran Tata Tertib</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={resolveScopedStudentId(violationForm.studentId)}
                onChange={(e) => setViolationForm({ ...violationForm, studentId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {scopedStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className})
                  </option>
                ))}
              </select>
              <select
                value={violationForm.category}
                onChange={(e) =>
                  setViolationForm({
                    ...violationForm,
                    category: e.target.value as ViolationRecord['category'],
                    points: e.target.value === 'Berat' ? 50 : e.target.value === 'Sedang' ? 20 : 10,
                  })
                }
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="Ringan">Ringan (+10 poin)</option>
                <option value="Sedang">Sedang (+20 poin)</option>
                <option value="Berat">Berat (+50 poin)</option>
              </select>
              <input
                type="text"
                required
                placeholder="Uraian pelanggaran tata tertib"
                value={violationForm.description}
                onChange={(e) => setViolationForm({ ...violationForm, description: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Simpan
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">Akumulasi Poin & Surat Peringatan Otomatis</h3>
              <button
                type="button"
                onClick={() =>
                  exportTableToPdf({
                    filename: 'rekap-pelanggaran-dan-sp',
                    title: 'Rekap Akumulasi Poin & Surat Peringatan (SP)',
                    subtitle: `SP 1: 25 poin · SP 2: 50 poin · SP 3: 75 poin · Panggilan Ortu: 100+ poin`,
                    schoolName: state.identity.name,
                    columns: ['Siswa', 'Kelas', 'Total Poin', 'Status SP', 'Tindak Lanjut'],
                    rows: scopedStudents.map((s) => {
                      const pts = calculateViolationPoints(scopedViolations, s.id);
                      const info = getWarningLetterLevel(pts);
                      return [s.name, s.className, pts, info.level, info.action];
                    }),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Cetak Rekap SP
              </button>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Siswa</th>
                  <th className="px-4 py-3 text-right">Total Poin</th>
                  <th className="px-4 py-3">Status SP Otomatis</th>
                  <th className="px-4 py-3">Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedStudents.map((s) => {
                  const pts = calculateViolationPoints(scopedViolations, s.id);
                  const sp = getWarningLetterLevel(pts);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.className}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-bold">
                        {pts}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">
                        <span
                          className={
                            pts >= 50
                              ? 'text-red-700'
                              : pts >= 25
                              ? 'text-amber-700'
                              : 'text-emerald-800'
                          }
                        >
                          {sp.level}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{sp.action}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRESTASI */}
      {tab === 'prestasi' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddAchSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <select
              value={resolveScopedStudentId(achForm.studentId)}
              onChange={(e) => setAchForm({ ...achForm, studentId: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {scopedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Nama prestasi / kejuaraan"
              value={achForm.title}
              onChange={(e) => setAchForm({ ...achForm, title: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={achForm.level}
              onChange={(e) =>
                setAchForm({ ...achForm, level: e.target.value as AchievementRecord['level'] })
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {['Sekolah', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Nasional'].map((lv) => (
                <option key={lv} value={lv}>
                  Tingkat {lv}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Penghargaan (Piala / Beasiswa)"
              value={achForm.award}
              onChange={(e) => setAchForm({ ...achForm, award: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
            >
              Simpan Prestasi
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {scopedAchievements.map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                <p className="text-xs font-semibold text-amber-700">
                  Tingkat {a.level} · {a.date}
                </p>
                <h3 className="text-sm font-bold text-slate-900">{a.title}</h3>
                <p className="text-xs text-slate-600">{a.award}</p>
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                  {a.studentName} · {a.className}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KARAKTER & BK */}
      {tab === 'bk' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddBkSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-slate-900">Catat Perkembangan Karakter & Bimbingan Konseling</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={resolveScopedStudentId(bkForm.studentId)}
                onChange={(e) => setBkForm({ ...bkForm, studentId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {scopedStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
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
                className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                Simpan BK
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {scopedCounseling.map((bk) => (
              <div key={bk.id} className="p-5 space-y-1.5">
                <p className="text-xs font-semibold text-emerald-800">
                  {bk.characterAspect} · {bk.date} · {bk.counselorName}
                </p>
                <h3 className="text-sm font-bold text-slate-900">
                  {bk.studentName} ({bk.className})
                </h3>
                <p className="text-sm text-slate-700">{bk.summary}</p>
                <p className="text-xs text-slate-500">Tindak lanjut: {bk.followUp}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* JADWAL PIKET GURU */}
      {tab === 'piket' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddDutySubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <select
              value={dutyForm.day}
              onChange={(e) =>
                setDutyForm({ ...dutyForm, day: e.target.value as DutySchedule['day'] })
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={dutyForm.teacherName}
              onChange={(e) => setDutyForm({ ...dutyForm, teacherName: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {state.teachers.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Area tugas (Gerbang / Koridor)"
              value={dutyForm.area}
              onChange={(e) => setDutyForm({ ...dutyForm, area: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Catatan piket"
              value={dutyForm.notes}
              onChange={(e) => setDutyForm({ ...dutyForm, notes: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
            >
              Tambah Piket
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Hari & Shift</th>
                  <th className="px-4 py-3">Guru Piket</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Tugas / Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.dutySchedules.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {d.day} · {d.shift}
                    </td>
                    <td className="px-4 py-3 text-slate-800">{d.teacherName}</td>
                    <td className="px-4 py-3 text-emerald-800 font-medium">{d.area}</td>
                    <td className="px-4 py-3 text-slate-600">{d.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NOTIFIKASI WHATSAPP ORANG TUA */}
      {tab === 'whatsapp' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-800" />
              Antrean & Riwayat Notifikasi WhatsApp Orang Tua
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Terbentuk otomatis saat siswa tercatat tidak masuk atau memiliki nilai di bawah KKM.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {scopedNotifications.map((n) => (
              <div key={n.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-slate-500 tabular-nums">
                    {n.timestamp} · {n.category} · {n.channel} · {n.recipientName} ({n.recipientPhone})
                  </p>
                  <p className="text-sm text-slate-800">{n.message}</p>
                </div>
                {n.channel === 'WhatsApp' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(n.message);
                        onNotify('Isi pesan WhatsApp disalin.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Salin
                    </button>
                    <a
                      href={buildWhatsAppUrl(n.recipientPhone, n.message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Buka WhatsApp
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INTEGRASI BIOMETRIK (SIDIK JARI & WAJAH) */}
      {tab === 'biometrik' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Fingerprint className="w-5 h-5 text-emerald-800" />
                Presensi Biometrik (Sidik Jari & Pengenalan Wajah)
              </h2>
              <p className="text-sm text-slate-600">
                Uji pindai wajah langsung dari kamera perangkat untuk mencatat kehadiran siswa secara otomatis.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={resolveScopedStudentId(selectedBioStudent)}
                onChange={(e) => setSelectedBioStudent(e.target.value)}
                aria-label="Pilih siswa biometrik"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {scopedStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowFaceModal(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer min-h-[40px]"
              >
                <Camera className="w-4 h-4" /> Absen Wajah
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {state.biometricDevices.map((dev) => (
              <div key={dev.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                <p className={`text-xs font-semibold ${dev.status === 'Terhubung' ? 'text-emerald-800' : 'text-amber-700'}`}>
                  {dev.status} · {dev.type}
                </p>
                <h3 className="text-sm font-bold text-slate-900">{dev.name}</h3>
                <p className="text-xs text-slate-600">Lokasi: {dev.location}</p>
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 tabular-nums">
                  Terdaftar: {dev.enrolledCount} akun · Sinkron: {dev.lastSync}
                </p>
              </div>
            ))}
          </div>

          {showFaceModal && (
            <FaceVerifyModal
              title="Presensi Pengenalan Wajah"
              subtitle="Pencatatan kehadiran real-time siswa SMK TI NWDI Wanasaba"
              onClose={() => setShowFaceModal(false)}
              onVerified={() => {
                setShowFaceModal(false);
                const targetId = resolveScopedStudentId(selectedBioStudent);
                const s = scopedStudents.find((st) => st.id === targetId);
                if (s) {
                  onRecordAttendance({
                    id: `att-bio-${Date.now()}`,
                    date: today,
                    period: 'Harian',
                    studentId: s.id,
                    studentName: s.name,
                    classId: s.classId,
                    className: s.className,
                    subjectName: 'Presensi Biometrik',
                    status: 'Hadir',
                    source: 'Wajah',
                  });
                  onNotify(`Absensi wajah berhasil: ${s.name} tercatat Hadir.`);
                }
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};
