import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  UserCheck,
  Users,
} from 'lucide-react';
import type { NavSection, RoleType, SchoolDatabaseState } from '../types/school';
import { calculateAttendanceStats } from '../utils/schoolLogic';
import { canAccessSection, getRolePolicy } from '../utils/roleAccess';
import { ROLE_LABELS, SCHOOL_ASSETS } from '../data/seedData';

interface DashboardViewProps {
  state: SchoolDatabaseState;
  activeRole: RoleType;
  onNavigate: (section: NavSection) => void;
}

const DAILY_ATTENDANCE_TREND = [
  { day: 'Sen', hadir: 94, izin: 3, alpha: 3 },
  { day: 'Sel', hadir: 96, izin: 2, alpha: 2 },
  { day: 'Rab', hadir: 92, izin: 5, alpha: 3 },
  { day: 'Kam', hadir: 95, izin: 3, alpha: 2 },
  { day: 'Jum', hadir: 97, izin: 2, alpha: 1 },
  { day: 'Sab', hadir: 93, izin: 4, alpha: 3 },
];

const SEMESTER_GRADE_TREND = [
  { semester: 'Sem 1', rataRata: 78.4 },
  { semester: 'Sem 2', rataRata: 81.2 },
  { semester: 'Sem 3', rataRata: 83.6 },
  { semester: 'Sem 4', rataRata: 85.1 },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  activeRole,
  onNavigate,
}) => {
  const policy = getRolePolicy(activeRole);
  const canSeeGuru = canAccessSection(activeRole, 'monitoring_guru');
  const canSeeSiswa = canAccessSection(activeRole, 'monitoring_siswa');
  const canSeeCbt = canAccessSection(activeRole, 'cbt');
  const canSeeRaport = canAccessSection(activeRole, 'eraport');

  const attendanceStats = calculateAttendanceStats(state.attendance);
  const activeExams = state.exams.filter((e) => e.status !== 'Selesai');
  const belowKkmCount = state.grades.filter((g) => g.finalScore < g.kkm).length;
  const totalStudentsCount = state.classes.reduce((sum, c) => sum + c.studentCount, 0);
  const averageGrade = state.grades.length
    ? Math.round(
        (state.grades.reduce((s, g) => s + g.finalScore, 0) / state.grades.length) * 10,
      ) / 10
    : 0;

  return (
    <div className="space-y-6">
      {/* Executive Welcome Strip */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-emerald-800">
              {ROLE_LABELS[activeRole]} · {policy.scopeLabel} · TA {state.identity.academicYear} Semester {state.identity.semester}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {state.identity.name}
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              {policy.scopeDescription}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {canSeeGuru && (activeRole === 'kepala_sekolah' || activeRole === 'wakakur') && (
              <button
                type="button"
                onClick={() => onNavigate('monitoring_guru')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 transition-colors cursor-pointer min-h-[40px]"
              >
                <UserCheck className="w-4 h-4" />
                <span>
                  {activeRole === 'kepala_sekolah'
                    ? 'Buka Monitoring Guru & Waka'
                    : 'Monitoring Guru & Jurnal'}
                </span>
              </button>
            )}
            {canSeeSiswa && (
              <button
                type="button"
                onClick={() => onNavigate('monitoring_siswa')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer min-h-[40px] ${
                  activeRole === 'wakakur'
                    ? 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    : 'bg-emerald-800 text-white hover:bg-emerald-900'
                }`}
              >
                <ClipboardList className={`w-4 h-4 ${activeRole === 'wakakur' ? 'text-emerald-800' : ''}`} />
                <span>
                  {activeRole === 'guru'
                    ? 'Pantau Siswa & Pembelajaran'
                    : activeRole === 'wali_kelas'
                      ? `Pantau Kelas ${policy.homeroomClassName ?? ''}`
                      : activeRole === 'orang_tua'
                        ? 'Pantau Kehadiran Anak'
                        : 'Catat Absensi & Poin'}
                </span>
              </button>
            )}
            {canSeeGuru && activeRole === 'guru' && (
              <button
                type="button"
                onClick={() => onNavigate('monitoring_guru')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px]"
              >
                <UserCheck className="w-4 h-4 text-emerald-800" />
                <span>Absensi & Jurnal Kelas</span>
              </button>
            )}
            {canSeeCbt && (
              <button
                type="button"
                onClick={() => onNavigate('cbt')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px]"
              >
                <BookOpenCheck className="w-4 h-4 text-emerald-800" />
                <span>Buka Modul CBT</span>
              </button>
            )}
            {!canSeeCbt && canSeeRaport && (
              <button
                type="button"
                onClick={() => onNavigate('eraport')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px]"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-800" />
                <span>{activeRole === 'orang_tua' ? 'Lihat E-Raport Anak' : 'Buka E-Raport'}</span>
              </button>
            )}
          </div>
        </div>
        <div className="lg:col-span-4 relative min-h-[160px] bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
          <img
            src={state.identity.heroImageUrl || SCHOOL_ASSETS.campusHero}
            alt="Gedung sekolah SMK TI NWDI Wanasaba"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Primary KPI Grid — 4 clean single-elevation cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Total Peserta Didik</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {totalStudentsCount}
          </p>
          <p className="text-xs text-slate-500">
            {state.classes.length} rombongan belajar aktif
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Kehadiran Hari Ini</p>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-800 font-mono tabular-nums">
            {attendanceStats.attendanceRate}%
          </p>
          <p className="text-xs text-slate-500">
            {attendanceStats.alpha} alpha · {attendanceStats.izin} izin
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Rata-rata Nilai</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {averageGrade}
          </p>
          <p className="text-xs text-amber-700 font-medium">
            {belowKkmCount} nilai di bawah KKM
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Guru & Tenaga Pendidik</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {state.teachers.length}
          </p>
          <p className="text-xs text-slate-500">
            {state.teachers.filter((t) => t.todayStatus === 'Hadir').length} hadir tepat waktu
          </p>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">Statistik Kehadiran Mingguan</h3>
              <p className="text-xs text-slate-500">Persentase hadir, izin, dan alpha seluruh kelas</p>
            </div>
            {canSeeSiswa && (
              <button
                type="button"
                onClick={() => onNavigate('monitoring_siswa')}
                className="text-xs font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                Detail <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DAILY_ATTENDANCE_TREND} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="hadir" name="Hadir (%)" fill="#065f46" radius={[4, 4, 0, 0]} />
                <Bar dataKey="izin" name="Izin/Sakit (%)" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="alpha" name="Alpha (%)" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">Perkembangan Nilai Semester</h3>
              <p className="text-xs text-slate-500">Evaluasi rata-rata E-Raport sekolah</p>
            </div>
            {canSeeRaport && (
              <button
                type="button"
                onClick={() => onNavigate('eraport')}
                className="text-xs font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                Raport <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SEMESTER_GRADE_TREND} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#065f46" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#065f46" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[70, 95]} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rataRata"
                  name="Rata-rata Nilai"
                  stroke="#065f46"
                  strokeWidth={2.5}
                  fill="url(#gradeGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom Operational Row: Upcoming Exams + Principal & Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-emerald-800" />
              <h3 className="text-base font-bold text-slate-900">Jadwal CBT Aktif & Mendatang</h3>
            </div>
            {canSeeCbt && (
              <button
                type="button"
                onClick={() => onNavigate('cbt')}
                className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap cursor-pointer"
              >
                Kelola CBT
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {activeExams.map((exam) => (
              <div key={exam.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{exam.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {exam.className} · {exam.date} · {exam.startTime} WITA · {exam.durationMinutes} menit
                  </p>
                </div>
                <div className="text-xs font-semibold whitespace-nowrap shrink-0">
                  <span className={exam.status === 'Berlangsung' ? 'text-emerald-800' : 'text-amber-700'}>
                    {exam.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-center gap-4">
            <img
              src={SCHOOL_ASSETS.principalAvatar}
              alt="Kepala Sekolah SMK TI NWDI Wanasaba"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Kepala Sekolah</p>
              <p className="text-sm font-bold text-slate-900 truncate">{state.identity.principalName}</p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                NIP {state.identity.principalNip}
              </p>
              <p className="text-xs text-emerald-800 font-medium mt-1">
                NPSN {state.identity.npsn} · Akreditasi {state.identity.accreditation}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-800" />
                Notifikasi Terbaru
              </h3>
              {canSeeSiswa && (
                <button
                  type="button"
                  onClick={() => onNavigate('monitoring_siswa')}
                  className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
                >
                  Riwayat
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {state.notifications.slice(0, 2).map((n) => (
                <div key={n.id} className="text-xs border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0">
                  <p className="font-semibold text-slate-800">
                    {n.category} · {n.recipientName}
                  </p>
                  <p className="text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
