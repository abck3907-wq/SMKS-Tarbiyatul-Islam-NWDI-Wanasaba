import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import type { RoleType, SchoolIdentity } from '../types/school';
import { ROLE_LABELS, SCHOOL_ASSETS } from '../data/seedData';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginPortalProps {
  identity: SchoolIdentity;
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, password: string, role: RoleType) => Promise<void>;
  onEmailRegister: (
    email: string,
    password: string,
    displayName: string,
    role: RoleType,
  ) => Promise<void>;
  onPasswordReset: (email: string) => Promise<boolean>;
  onEnterWorkspace: (role: RoleType) => void;
  authLoading: boolean;
  authError: string | null;
  authNotice: string | null;
  onClearAuthFeedback: () => void;
}

const PORTAL_ROLES: Array<{
  role: RoleType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'admin',
    label: 'Administrator',
    desc: 'Kendali penuh Dapodik, manajemen kelas, akun & seluruh monitoring sekolah',
    icon: ShieldCheck,
  },
  {
    role: 'kepala_sekolah',
    label: 'Kepala Sekolah',
    desc: 'Monitoring kinerja guru, Waka Kurikulum, Waka Kesiswaan, jurnal & Dapodik',
    icon: UserCheck,
  },
  {
    role: 'wakakur',
    label: 'Waka & Guru',
    desc: 'Pantau guru, wali kelas, jurnal pelajaran & proses belajar siswa',
    icon: UserCheck,
  },
  {
    role: 'siswa',
    label: 'Akun Siswa',
    desc: 'Ujian CBT aman, jadwal pelajaran, presensi & capaian nilai',
    icon: GraduationCap,
  },
  {
    role: 'orang_tua',
    label: 'Akun Orang Tua',
    desc: 'Pantau E-Raport, absensi real-time, notifikasi KKM & chat guru',
    icon: Users,
  },
];

const SELECTABLE_ROLES: RoleType[] = [
  'admin',
  'kepala_sekolah',
  'wakakur',
  'wakasis',
  'wali_kelas',
  'guru',
  'siswa',
  'orang_tua',
];

export const LoginPortal: React.FC<LoginPortalProps> = ({
  identity,
  onGoogleLogin,
  onEmailLogin,
  onEmailRegister,
  onPasswordReset,
  onEnterWorkspace,
  authLoading,
  authError,
  authNotice,
  onClearAuthFeedback,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<RoleType>('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setLocalError(null);
    onClearAuthFeedback();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearAuthFeedback();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError('Silakan masukkan alamat email Anda.');
      return;
    }
    if (!password || password.length < 6) {
      setLocalError('Kata sandi minimal 6 karakter.');
      return;
    }

    if (mode === 'register') {
      if (!displayName.trim()) {
        setLocalError('Silakan masukkan nama lengkap Anda.');
        return;
      }
      await onEmailRegister(trimmedEmail, password, displayName.trim(), selectedRole);
    } else {
      await onEmailLogin(trimmedEmail, password, selectedRole);
    }
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError('Masukkan alamat email terlebih dahulu untuk mengirim tautan reset sandi.');
      return;
    }
    await onPasswordReset(trimmedEmail);
  };

  const activeError = localError || authError;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Minimal Header */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={identity.logoUrl || SCHOOL_ASSETS.emblem}
              alt="Lambang SMK Tarbiyatul Islam NWDI Wanasaba"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 bg-white"
            />
            <div className="min-w-0">
              <span className="block font-display font-bold text-sm sm:text-base text-slate-900 truncate whitespace-nowrap leading-tight">
                SMK TI NWDI Wanasaba
              </span>
              <span className="hidden sm:block text-[11px] text-slate-500 truncate">
                NPSN {identity.npsn} · Lombok Timur, NTB
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <a
              href="#akses-peran"
              className="hidden sm:inline-flex items-center px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-emerald-800 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors whitespace-nowrap min-h-[38px]"
            >
              Akses Peran
            </a>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Login */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 lg:py-12 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          {/* Campus Visual Panel (Left on Desktop, Second on Mobile) */}
          <div className="order-2 lg:order-1 lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-emerald-950 min-h-[320px] lg:min-h-[560px] flex flex-col justify-end">
            <img
              src={identity.heroImageUrl || SCHOOL_ASSETS.campusHero}
              alt="Kampus SMK Tarbiyatul Islam NWDI Wanasaba Lombok Timur"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/55 to-emerald-950/25" />

            <div className="relative z-10 p-6 sm:p-8 space-y-4 text-white">
              <div className="flex items-center gap-3">
                <img
                  src={identity.logoUrl || SCHOOL_ASSETS.emblem}
                  alt="Logo sekolah"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover border border-white/30 bg-white shrink-0"
                />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-emerald-200 truncate">
                    {identity.foundation}
                  </span>
                  <span className="block text-[11px] text-slate-200/90">
                    NPSN {identity.npsn} · Akreditasi {identity.accreditation}
                  </span>
                </div>
              </div>
              <h1
                className="font-display font-extrabold leading-snug text-white"
                style={{ fontSize: 'clamp(1.55rem, 2.8vw, 2.35rem)', textWrap: 'balance' }}
              >
                {identity.name}
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed max-w-lg">
                Sistem administrasi terpadu berbasis cloud untuk Manajemen Dapodik, Monitoring Guru
                dan Siswa, Ujian CBT Aman, serta E-Raport real-time tanpa penyimpanan lokal peramban.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-white/15 text-xs">
                <div>
                  <p className="text-slate-300">Akreditasi</p>
                  <p className="font-semibold text-white mt-0.5">Nilai {identity.accreditation}</p>
                </div>
                <div>
                  <p className="text-slate-300">Tahun Ajaran</p>
                  <p className="font-semibold text-white mt-0.5">
                    {identity.academicYear} ({identity.semester})
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-slate-300">Platform</p>
                  <p className="font-semibold text-white mt-0.5 inline-flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
                    Web & PWA
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Login Form Card (Right on Desktop, First on Mobile) */}
          <div className="order-1 lg:order-2 lg:col-span-6 flex items-center">
            <div className="w-full max-w-lg mx-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  {mode === 'login' ? 'Masuk ke Akun' : 'Daftar Akun Baru'}
                </h2>
                <p className="text-sm text-slate-500">
                  {mode === 'login'
                    ? 'Silakan masuk menggunakan email terdaftar atau akun Google sekolah.'
                    : 'Buat akun baru untuk mengakses portal administrasi sekolah berbasis cloud.'}
                </p>
              </div>

              {/* Mode Switcher */}
              <div
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200"
                role="tablist"
                aria-label="Pilih mode autentikasi"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer min-h-[40px] ${
                    mode === 'login'
                      ? 'bg-white text-emerald-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer min-h-[40px] ${
                    mode === 'register'
                      ? 'bg-white text-emerald-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Daftar Akun
                </button>
              </div>

              {activeError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                >
                  {activeError}
                </div>
              )}

              {authNotice && (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                  <span>{authNotice}</span>
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Contoh: Siti Rahmawati, S.Kom."
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 min-h-[44px]"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="nama@smktinwdiwanasaba.sch.id"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 min-h-[44px]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Kata Sandi
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => void handleForgotPassword()}
                        disabled={authLoading}
                        className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer disabled:opacity-60"
                      >
                        Lupa kata sandi?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      placeholder="Minimal 6 karakter"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-role"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Peran Akses
                  </label>
                  <select
                    id="login-role"
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as RoleType)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 min-h-[44px]"
                  >
                    {SELECTABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors min-h-[46px] cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {authLoading
                      ? 'Memproses...'
                      : mode === 'login'
                        ? 'Masuk ke Sistem'
                        : 'Daftar Akun Baru'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Divider */}
              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink-0 mx-3 text-xs font-medium text-slate-400">
                  atau lanjutkan dengan
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <button
                type="button"
                onClick={() => void onGoogleLogin()}
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors min-h-[46px] cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>Masuk dengan Akun Google</span>
              </button>

              <p className="text-[11px] text-center text-slate-500 leading-relaxed">
                Data disinkronkan langsung ke database cloud sekolah tanpa menggunakan penyimpanan
                lokal (localStorage).
              </p>
            </div>
          </div>
        </section>

        {/* Quick Role Workspace Preview */}
        <section id="akses-peran" className="space-y-5 border-t border-slate-200 pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Akses Cepat Ruang Kerja (Mode Tinjau)</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Buka langsung tampilan Administrator, Kepala Sekolah, Waka/Guru, Siswa, atau Orang Tua untuk peninjauan cepat.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {PORTAL_ROLES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => onEnterWorkspace(item.role)}
                  className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-emerald-700/40 hover:bg-emerald-50/40 transition-colors flex flex-col justify-between gap-4 cursor-pointer min-h-[144px]"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-700/15">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{item.label}</h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    Masuk ruang kerja
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <p className="font-semibold text-slate-700">{identity.name}</p>
            <p className="mt-0.5">
              {identity.address}, {identity.district}, {identity.province} · Telp. {identity.phone}
            </p>
          </div>
          <p className="whitespace-nowrap">Kepala Sekolah: {identity.principalName}</p>
        </footer>
      </main>
    </div>
  );
};
