import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  ShieldCheck,
  Smartphone,
  UserCog,
  X,
} from 'lucide-react';
import type { RoleType, SchoolDatabaseState, UserAccount } from '../types/school';
import { ROLE_LABELS } from '../data/seedData';
import { provisionAuthUserSafely } from '../lib/firebase';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsAccountsViewProps {
  state: SchoolDatabaseState;
  activeRole: RoleType;
  isCloudSynced: boolean;
  userEmail: string | null;
  onAddAccount: (acc: UserAccount) => void;
  onUpdateAccount: (acc: UserAccount) => void;
  onToggleAccountStatus: (id: string) => void;
  onSwitchRole: (role: RoleType) => void;
  onGoogleLogin: () => Promise<void>;
  onNotify: (msg: string) => void;
}

type RoleFilter = 'semua' | 'admin' | 'guru' | 'siswa' | 'orang_tua';

export const SettingsAccountsView: React.FC<SettingsAccountsViewProps> = ({
  state,
  activeRole,
  isCloudSynced,
  userEmail,
  onAddAccount,
  onUpdateAccount,
  onToggleAccountStatus,
  onSwitchRole,
  onGoogleLogin,
  onNotify,
}) => {
  const [filter, setFilter] = useState<RoleFilter>('semua');
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    role: 'siswa' as RoleType,
    phone: '',
    linkedStudentId: state.students[0]?.id ?? 's-1',
    classLabel: 'XI TKJ 1',
  });

  const filtered = state.accounts.filter((acc) => {
    if (filter === 'semua') return true;
    if (filter === 'guru') {
      return ['guru', 'wali_kelas', 'wakakur', 'wakasis'].includes(acc.role);
    }
    return acc.role === filter;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!form.displayName.trim() || !form.email.trim()) {
      setCreateError('Nama lengkap dan alamat email wajib diisi.');
      return;
    }
    if (form.password.length < 6) {
      setCreateError('Kata sandi minimal 6 karakter.');
      return;
    }

    const emailTrimmed = form.email.trim();
    const displayNameTrimmed = form.displayName.trim();
    const passwordSnapshot = form.password;
    const derivedUsername = emailTrimmed.split('@')[0];
    const linkedStudent =
      form.role === 'siswa' || form.role === 'orang_tua'
        ? state.students.find((s) => s.id === form.linkedStudentId)
        : undefined;

    setCreatingAccount(true);
    try {
      const authRes = isCloudSynced
        ? await provisionAuthUserSafely(emailTrimmed, passwordSnapshot, displayNameTrimmed)
        : { status: 'skipped' as const };

      // Never store plaintext password inside UserAccount or Firestore records
      onAddAccount({
        id: `acc-${Date.now()}`,
        displayName: displayNameTrimmed,
        email: emailTrimmed,
        username: derivedUsername,
        role: form.role,
        phone: form.phone.trim() || '081900000000',
        status: 'aktif',
        linkedStudentId: linkedStudent?.id,
        classLabel: linkedStudent?.className,
      });

      setForm({ ...form, displayName: '', email: '', password: '', phone: '' });
      setShowCreatePassword(false);

      if (authRes.status === 'created') {
        onNotify(`Akun ${ROLE_LABELS[form.role]} berhasil dibuat dan aktif untuk login kata sandi.`);
      } else if (authRes.message) {
        onNotify(authRes.message);
      } else {
        onNotify(`Akun ${ROLE_LABELS[form.role]} berhasil dibuat dan siap digunakan.`);
      }
    } finally {
      setCreatingAccount(false);
    }
  };

  const openEditModal = (acc: UserAccount) => {
    setEditError(null);
    setEditingAccount({ ...acc });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    if (!editingAccount.displayName.trim() || !editingAccount.email.trim()) {
      setEditError('Nama lengkap dan alamat email wajib diisi.');
      return;
    }
    const needsStudentLink =
      editingAccount.role === 'siswa' || editingAccount.role === 'orang_tua';
    const linkedStudent = needsStudentLink
      ? state.students.find((s) => s.id === editingAccount.linkedStudentId)
      : undefined;

    onUpdateAccount({
      ...editingAccount,
      displayName: editingAccount.displayName.trim(),
      email: editingAccount.email.trim(),
      username:
        editingAccount.username.trim() || editingAccount.email.trim().split('@')[0],
      phone: editingAccount.phone.trim() || '081900000000',
      linkedStudentId: needsStudentLink ? editingAccount.linkedStudentId : undefined,
      classLabel: needsStudentLink
        ? (linkedStudent?.className ?? editingAccount.classLabel)
        : undefined,
    });
    onNotify(`Data akun ${editingAccount.displayName.trim()} berhasil diperbarui.`);
    setEditingAccount(null);
    setEditError(null);
  };

  return (
    <div className="space-y-6">
      {/* Cloud Sync & PWA Status */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-800" />
              Database Cloud (Tanpa localStorage)
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Seluruh perubahan akun, absensi, nilai E-Raport, dan chat tersimpan langsung di
              database cloud ketika Anda masuk dengan akun Google — bebas ketergantungan penyimpanan
              lokal peramban.
            </p>
            {isCloudSynced ? (
              <p className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Tersinkron dengan {userEmail}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => void onGoogleLogin()}
                className="mt-2 inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Masuk Google untuk Sinkronisasi
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-800" />
              Aplikasi Web & Mobile (PWA)
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pasang aplikasi ini di Android, iPhone, atau laptop untuk pengalaman layar penuh
              seperti aplikasi mobile asli.
            </p>
            <div className="pt-1">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </section>

      {/* Tambah Akun Baru */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <UserCog className="w-4 h-4 text-emerald-800" />
          Buat Akun Siap Pakai (Admin, Guru, Siswa, Orang Tua)
        </h2>
        {createError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {createError}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Nama lengkap"
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Alamat email Google"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="relative">
            <input
              type={showCreatePassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              aria-label="Kata sandi akun baru"
              placeholder="Kata sandi (min. 6 karakter)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-slate-200 pl-3 pr-10 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowCreatePassword((prev) => !prev)}
              aria-label={showCreatePassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {showCreatePassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as RoleType })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
          >
            {Object.entries(ROLE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Nomor WhatsApp"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
          />
          {(form.role === 'siswa' || form.role === 'orang_tua') && (
            <select
              value={form.linkedStudentId}
              onChange={(e) => setForm({ ...form, linkedStudentId: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white lg:col-span-2"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  Tautkan ke siswa: {s.name} ({s.className})
                </option>
              ))}
            </select>
          )}
          <button
            type="submit"
            disabled={creatingAccount}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{creatingAccount ? 'Menyimpan...' : 'Tambah Akun'}</span>
          </button>
        </div>
      </form>

      {/* Daftar Akun Siap Pakai */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">Direktori Akun Pengguna</h3>
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'semua', label: 'Semua' },
              { id: 'admin', label: 'Administrator' },
              { id: 'guru', label: 'Guru & Waka' },
              { id: 'siswa', label: 'Siswa' },
              { id: 'orang_tua', label: 'Orang Tua' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id as RoleFilter)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  filter === f.id
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Nama & Email</th>
                <th className="px-4 py-3">Username / NISN</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">No. WA</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((acc) => (
                <tr key={acc.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{acc.displayName}</p>
                    <p className="text-xs text-slate-500">{acc.email}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{acc.username}</td>
                  <td className="px-4 py-3 font-medium text-emerald-800">
                    {ROLE_LABELS[acc.role]}
                    {acc.classLabel ? <span className="text-slate-400"> · {acc.classLabel}</span> : null}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                    {acc.phone}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <span className={acc.status === 'aktif' ? 'text-emerald-800' : 'text-red-700'}>
                      {acc.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(acc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border border-emerald-700/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchRole(acc.role);
                          onNotify(`Beralih ke tampilan peran: ${ROLE_LABELS[acc.role]}.`);
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                          activeRole === acc.role
                            ? 'bg-emerald-800 text-white border-emerald-800'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Uji Peran
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleAccountStatus(acc.id)}
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        {acc.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Edit Akun Pengguna */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-account-title"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 id="edit-account-title" className="text-base font-bold text-slate-900">
                  Edit Akun Pengguna
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbarui data profil, peran akses, nomor WhatsApp, atau status akun.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog edit akun"
                onClick={() => {
                  setEditingAccount(null);
                  setEditError(null);
                }}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {editError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="edit-acc-name" className="block text-xs font-semibold text-slate-600">
                    Nama Lengkap
                  </label>
                  <input
                    id="edit-acc-name"
                    type="text"
                    required
                    value={editingAccount.displayName}
                    onChange={(e) =>
                      setEditingAccount({ ...editingAccount, displayName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="edit-acc-email" className="block text-xs font-semibold text-slate-600">
                    Alamat Email
                  </label>
                  <input
                    id="edit-acc-email"
                    type="email"
                    required
                    value={editingAccount.email}
                    onChange={(e) =>
                      setEditingAccount({ ...editingAccount, email: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-acc-username" className="block text-xs font-semibold text-slate-600">
                    Username / NISN
                  </label>
                  <input
                    id="edit-acc-username"
                    type="text"
                    value={editingAccount.username}
                    onChange={(e) =>
                      setEditingAccount({ ...editingAccount, username: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-acc-phone" className="block text-xs font-semibold text-slate-600">
                    Nomor WhatsApp
                  </label>
                  <input
                    id="edit-acc-phone"
                    type="text"
                    value={editingAccount.phone}
                    onChange={(e) =>
                      setEditingAccount({ ...editingAccount, phone: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-acc-role" className="block text-xs font-semibold text-slate-600">
                    Peran Akses
                  </label>
                  <select
                    id="edit-acc-role"
                    value={editingAccount.role}
                    onChange={(e) =>
                      setEditingAccount({
                        ...editingAccount,
                        role: e.target.value as RoleType,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    {Object.entries(ROLE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-acc-status" className="block text-xs font-semibold text-slate-600">
                    Status Akun
                  </label>
                  <select
                    id="edit-acc-status"
                    value={editingAccount.status}
                    onChange={(e) =>
                      setEditingAccount({
                        ...editingAccount,
                        status: e.target.value === 'nonaktif' ? 'nonaktif' : 'aktif',
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>

                {(editingAccount.role === 'siswa' || editingAccount.role === 'orang_tua') && (
                  <div className="space-y-1 sm:col-span-2">
                    <label
                      htmlFor="edit-acc-student"
                      className="block text-xs font-semibold text-slate-600"
                    >
                      Tautkan ke Siswa
                    </label>
                    <select
                      id="edit-acc-student"
                      value={editingAccount.linkedStudentId ?? state.students[0]?.id ?? ''}
                      onChange={(e) => {
                        const chosen = state.students.find((s) => s.id === e.target.value);
                        setEditingAccount({
                          ...editingAccount,
                          linkedStudentId: e.target.value,
                          classLabel: chosen?.className ?? editingAccount.classLabel,
                        });
                      }}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                    >
                      {state.students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.className})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingAccount(null);
                  setEditError(null);
                }}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[38px]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-800 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer min-h-[38px]"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
