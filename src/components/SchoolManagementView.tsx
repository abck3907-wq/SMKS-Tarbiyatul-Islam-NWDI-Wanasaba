import React, { useEffect, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  ImagePlus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ClassRoom,
  GradeRecord,
  ManajemenSubTab,
  ScheduleItem,
  SchoolDatabaseState,
  SchoolIdentity,
  Student,
  Subject,
  Teacher,
} from '../types/school';
import {
  calculateAttendanceStats,
  calculateSubjectFinalGrade,
  getPredikat,
} from '../utils/schoolLogic';
import { exportRowsToExcel, exportTableToPdf } from '../utils/exportUtils';
import { compressImageFileToDataUrl, isValidImageUrl } from '../utils/imageUtils';
import { SCHOOL_ASSETS } from '../data/seedData';

interface SchoolManagementViewProps {
  state: SchoolDatabaseState;
  activeTab: ManajemenSubTab;
  onUpdateIdentity: (identity: SchoolIdentity) => void;
  onAddTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (id: string) => void;
  onAddStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onAddClass: (cls: ClassRoom) => void;
  onAddSubject: (sub: Subject) => void;
  onAddSchedule: (item: ScheduleItem) => void;
  onUpsertGrade: (grade: GradeRecord) => void;
  onNotify: (msg: string) => void;
}

export const SchoolManagementView: React.FC<SchoolManagementViewProps> = ({
  state,
  activeTab: tab,
  onUpdateIdentity,
  onAddTeacher,
  onDeleteTeacher,
  onAddStudent,
  onDeleteStudent,
  onAddClass,
  onAddSubject,
  onAddSchedule,
  onUpsertGrade,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [identityForm, setIdentityForm] = useState<SchoolIdentity>(state.identity);
  const [scheduleDay, setScheduleDay] = useState<string>('Semua');
  const [uploadingAsset, setUploadingAsset] = useState<'logo' | 'hero' | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);

  useEffect(() => {
    setIdentityForm(state.identity);
  }, [state.identity]);

  // Forms
  const [newTeacher, setNewTeacher] = useState({
    name: '',
    nip: '',
    nuptk: '',
    subjectSpecialty: '',
    dapodikRole: 'Guru Mapel',
    additionalTask: '',
    teachingHours: 24,
    phone: '',
    email: '',
    status: 'GTY' as Teacher['status'],
    gender: 'L' as 'L' | 'P',
  });

  const [newStudent, setNewStudent] = useState({
    nis: '',
    nisn: '',
    name: '',
    gender: 'L' as 'L' | 'P',
    classId: state.classes[0]?.id ?? 'c-1',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    address: '',
  });

  const [newClass, setNewClass] = useState({
    name: '',
    level: 'X' as ClassRoom['level'],
    major: 'Teknik Komputer & Jaringan',
    homeroomTeacherId: state.teachers[0]?.id ?? 't-1',
    room: '',
    capacity: 32,
  });

  const [newSubject, setNewSubject] = useState({
    code: '',
    name: '',
    group: 'Kejuruan' as Subject['group'],
    kkm: 75,
    hoursPerWeek: 4,
    teacherId: state.teachers[0]?.id ?? 't-1',
  });

  const [newSchedule, setNewSchedule] = useState({
    day: 'Senin' as ScheduleItem['day'],
    period: 'Jam 1–2',
    timeRange: '07:15 – 08:45',
    classId: state.classes[0]?.id ?? 'c-1',
    subjectId: state.subjects[0]?.id ?? 'sub-1',
    room: 'Lab TKJ 1',
  });

  const [gradeForm, setGradeForm] = useState({
    studentId: state.students[0]?.id ?? 's-1',
    subjectId: state.subjects[0]?.id ?? 'sub-1',
    uh: 80,
    uts: 78,
    uas: 82,
    praktek: 85,
  });

  const q = search.trim().toLowerCase();
  const filteredTeachers = state.teachers.filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.dapodikRole.toLowerCase().includes(q) ||
      t.subjectSpecialty.toLowerCase().includes(q),
  );
  const filteredStudents = state.students.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.nisn.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q),
  );
  const filteredSchedules = state.schedules.filter(
    (s) =>
      (scheduleDay === 'Semua' || s.day === scheduleDay) &&
      (!q || s.subjectName.toLowerCase().includes(q) || s.className.toLowerCase().includes(q)),
  );

  const attendanceSummary = calculateAttendanceStats(state.attendance);

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identityForm.name.trim() || !identityForm.npsn.trim()) return;
    setMediaError(null);
    const cleanedLogo = identityForm.logoUrl?.trim() || '';
    const cleanedHero = identityForm.heroImageUrl?.trim() || '';
    if (cleanedLogo && !isValidImageUrl(cleanedLogo)) {
      setMediaError('URL Logo Sekolah harus diawali https://, http://, /, atau unggah file gambar.');
      return;
    }
    if (cleanedHero && !isValidImageUrl(cleanedHero)) {
      setMediaError('URL Gambar Tampilan Awal harus diawali https://, http://, /, atau unggah file gambar.');
      return;
    }
    onUpdateIdentity({
      ...identityForm,
      logoUrl: cleanedLogo || undefined,
      heroImageUrl: cleanedHero || undefined,
    });
    onNotify('Identitas, logo, dan gambar tampilan awal sekolah berhasil disimpan.');
  };

  const handleUploadAsset = async (
    kind: 'logo' | 'hero',
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setMediaError(null);
    setUploadingAsset(kind);
    try {
      const dataUrl = await compressImageFileToDataUrl(
        file,
        kind === 'logo'
          ? { maxWidth: 400, maxHeight: 400, quality: 0.85, preservePng: true }
          : { maxWidth: 1280, maxHeight: 720, quality: 0.78 },
      );
      setIdentityForm((prev) =>
        kind === 'logo'
          ? { ...prev, logoUrl: dataUrl }
          : { ...prev, heroImageUrl: dataUrl },
      );
      onNotify(
        kind === 'logo'
          ? 'Pratinjau logo sekolah diperbarui. Klik "Simpan Perubahan" untuk menerapkan.'
          : 'Pratinjau gambar tampilan awal diperbarui. Klik "Simpan Perubahan" untuk menerapkan.',
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setUploadingAsset(null);
    }
  };

  const handleAddTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacher.name.trim()) return;
    onAddTeacher({
      id: `t-${Date.now()}`,
      ...newTeacher,
      attendanceRate: 100,
      lateCount: 0,
      performanceScore: 90,
      todayStatus: 'Hadir',
      checkInTime: '06:55',
    });
    setNewTeacher({
      name: '',
      nip: '',
      nuptk: '',
      subjectSpecialty: '',
      dapodikRole: 'Guru Mapel',
      additionalTask: '',
      teachingHours: 24,
      phone: '',
      email: '',
      status: 'GTY',
      gender: 'L',
    });
    onNotify('Data guru berhasil ditambahkan.');
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.name.trim() || !newStudent.nisn.trim()) return;
    const cls = state.classes.find((c) => c.id === newStudent.classId) ?? state.classes[0];
    onAddStudent({
      id: `s-${Date.now()}`,
      nis: newStudent.nis || String(Math.floor(240200 + Math.random() * 500)),
      nisn: newStudent.nisn,
      name: newStudent.name,
      gender: newStudent.gender,
      classId: cls.id,
      className: cls.name,
      major: cls.major,
      parentName: newStudent.parentName || 'Wali Murid',
      parentPhone: newStudent.parentPhone || '081900000000',
      parentEmail: newStudent.parentEmail || 'wali@smktinwdiwanasaba.sch.id',
      address: newStudent.address || 'Wanasaba, Lombok Timur',
      status: 'Aktif',
      biometricStatus: 'Belum',
    });
    setNewStudent({
      nis: '',
      nisn: '',
      name: '',
      gender: 'L',
      classId: state.classes[0]?.id ?? 'c-1',
      parentName: '',
      parentPhone: '',
      parentEmail: '',
      address: '',
    });
    onNotify('Data siswa berhasil ditambahkan.');
  };

  const handleAddClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClass.name.trim()) return;
    const teacher = state.teachers.find((t) => t.id === newClass.homeroomTeacherId) ?? state.teachers[0];
    onAddClass({
      id: `c-${Date.now()}`,
      name: newClass.name,
      level: newClass.level,
      major: newClass.major,
      homeroomTeacherId: teacher.id,
      homeroomTeacherName: teacher.name,
      room: newClass.room || 'R. Baru',
      capacity: Number(newClass.capacity) || 32,
      studentCount: 0,
    });
    setNewClass({ ...newClass, name: '', room: '' });
    onNotify('Data kelas baru berhasil ditambahkan.');
  };

  const handleAddSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.name.trim() || !newSubject.code.trim()) return;
    const teacher = state.teachers.find((t) => t.id === newSubject.teacherId) ?? state.teachers[0];
    onAddSubject({
      id: `sub-${Date.now()}`,
      code: newSubject.code.toUpperCase(),
      name: newSubject.name,
      group: newSubject.group,
      kkm: Number(newSubject.kkm) || 75,
      hoursPerWeek: Number(newSubject.hoursPerWeek) || 2,
      teacherId: teacher.id,
      teacherName: teacher.name,
    });
    setNewSubject({ ...newSubject, code: '', name: '' });
    onNotify('Mata pelajaran berhasil ditambahkan.');
  };

  const handleAddScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cls = state.classes.find((c) => c.id === newSchedule.classId) ?? state.classes[0];
    const sub = state.subjects.find((s) => s.id === newSchedule.subjectId) ?? state.subjects[0];
    onAddSchedule({
      id: `sch-${Date.now()}`,
      day: newSchedule.day,
      period: newSchedule.period,
      timeRange: newSchedule.timeRange,
      classId: cls.id,
      className: cls.name,
      subjectId: sub.id,
      subjectName: sub.name,
      teacherId: sub.teacherId,
      teacherName: sub.teacherName,
      room: newSchedule.room || cls.room,
    });
    onNotify('Jadwal pelajaran berhasil ditambahkan.');
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    const student = state.students.find((s) => s.id === gradeForm.studentId);
    const subject = state.subjects.find((s) => s.id === gradeForm.subjectId);
    if (!student || !subject) return;
    const finalScore = calculateSubjectFinalGrade(
      Number(gradeForm.uh),
      Number(gradeForm.uts),
      Number(gradeForm.uas),
      Number(gradeForm.praktek),
    );
    const evalRes = getPredikat(finalScore, subject.kkm);
    onUpsertGrade({
      id: `gr-${student.id}-${subject.id}`,
      studentId: student.id,
      studentName: student.name,
      classId: student.classId,
      className: student.className,
      subjectId: subject.id,
      subjectName: subject.name,
      semester: `${state.identity.semester} ${state.identity.academicYear}`,
      kkm: subject.kkm,
      uh: Number(gradeForm.uh),
      uts: Number(gradeForm.uts),
      uas: Number(gradeForm.uas),
      praktek: Number(gradeForm.praktek),
      finalScore,
      predicate: evalRes.predicate,
      description: evalRes.description,
    });
    onNotify(`Nilai ${student.name} (${subject.name}) tersimpan: ${finalScore} (${evalRes.predicate}).`);
  };

  return (
    <div className="space-y-5">
      {/* Identitas Sekolah */}
      {tab === 'identitas' && (
        <form
          onSubmit={handleSaveIdentity}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Identitas Sekolah (Dapodik)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Informasi resmi sekolah yang dicantumkan pada header E-Raport dan surat administrasi.
              </p>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              Simpan Perubahan
            </button>
          </div>

          {/* Logo Sekolah & Gambar Tampilan Awal / Background */}
          <div className="space-y-3 border-b border-slate-200 pb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Logo Sekolah & Gambar Latar Tampilan Awal
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Digunakan otomatis pada halaman Login, sidebar navigasi, dan banner utama Dashboard.
              </p>
            </div>

            {mediaError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                {mediaError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Logo Sekolah Card */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-start gap-4">
                  <div className="w-20 h-20 rounded-xl border border-slate-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={identityForm.logoUrl || SCHOOL_ASSETS.emblem}
                      alt="Pratinjau logo sekolah"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-2 flex-1">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Logo Sekolah</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        PNG, JPG, atau WebP persegi (otomatis dikompresi).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors cursor-pointer min-h-[34px]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingAsset === 'logo' ? 'Memproses...' : 'Unggah Logo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploadingAsset !== null}
                          onChange={(e) => void handleUploadAsset('logo', e)}
                          className="sr-only"
                        />
                      </label>
                      {identityForm.logoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setIdentityForm((prev) => ({ ...prev, logoUrl: undefined }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[34px]"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Bawaan</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label htmlFor="id-logo-url" className="block text-[11px] font-semibold text-slate-600">
                    Atau URL Gambar Logo
                  </label>
                  <input
                    id="id-logo-url"
                    type="text"
                    placeholder="https://contoh.sch.id/logo.png"
                    value={
                      identityForm.logoUrl?.startsWith('data:')
                        ? ''
                        : (identityForm.logoUrl ?? '')
                    }
                    onChange={(e) =>
                      setIdentityForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              {/* Gambar Tampilan Awal / Background Sekolah Card */}
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 relative aspect-video rounded-xl border border-slate-200 bg-emerald-950 overflow-hidden">
                    <img
                      src={identityForm.heroImageUrl || SCHOOL_ASSETS.campusHero}
                      alt="Pratinjau gambar latar tampilan awal"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2.5 right-2.5 text-[10px] font-semibold text-white truncate">
                      Pratinjau Tampilan Awal
                    </span>
                  </div>
                  <div className="sm:col-span-7 min-w-0 space-y-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Gambar Sekolah / Background Awal
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        Ditampilkan sebagai latar halaman Login dan banner utama Dashboard.
                        Rasio ideal lanskap 16:9.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors cursor-pointer min-h-[34px]">
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{uploadingAsset === 'hero' ? 'Memproses...' : 'Unggah Gambar'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploadingAsset !== null}
                          onChange={(e) => void handleUploadAsset('hero', e)}
                          className="sr-only"
                        />
                      </label>
                      {identityForm.heroImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setIdentityForm((prev) => ({ ...prev, heroImageUrl: undefined }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[34px]"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Bawaan</span>
                        </button>
                      )}
                    </div>
                    <div className="space-y-1 pt-0.5">
                      <label htmlFor="id-hero-url" className="block text-[11px] font-semibold text-slate-600">
                        Atau URL Gambar Gedung / Background
                      </label>
                      <input
                        id="id-hero-url"
                        type="text"
                        placeholder="https://contoh.sch.id/kampus.jpg"
                        value={
                          identityForm.heroImageUrl?.startsWith('data:')
                            ? ''
                            : (identityForm.heroImageUrl ?? '')
                        }
                        onChange={(e) =>
                          setIdentityForm((prev) => ({ ...prev, heroImageUrl: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: 'name', label: 'Nama Satuan Pendidikan' },
              { key: 'npsn', label: 'NPSN' },
              { key: 'accreditation', label: 'Akreditasi' },
              { key: 'curriculum', label: 'Kurikulum' },
              { key: 'foundation', label: 'Yayasan / Naungan' },
              { key: 'principalName', label: 'Kepala Sekolah' },
              { key: 'principalNip', label: 'NIP Kepala Sekolah' },
              { key: 'academicYear', label: 'Tahun Ajaran' },
              { key: 'phone', label: 'Nomor Telepon' },
              { key: 'email', label: 'Email Sekolah' },
              { key: 'address', label: 'Alamat Jalan' },
              { key: 'district', label: 'Kecamatan / Kabupaten' },
            ].map((field) => (
              <div key={field.key} className="space-y-1">
                <label
                  htmlFor={`id-${field.key}`}
                  className="block text-xs font-semibold text-slate-600"
                >
                  {field.label}
                </label>
                <input
                  id={`id-${field.key}`}
                  type="text"
                  value={String(identityForm[field.key as keyof SchoolIdentity] ?? '')}
                  onChange={(e) =>
                    setIdentityForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            ))}
            <div className="space-y-1">
              <label htmlFor="id-semester" className="block text-xs font-semibold text-slate-600">
                Semester Aktif
              </label>
              <select
                id="id-semester"
                value={identityForm.semester}
                onChange={(e) =>
                  setIdentityForm((prev) => ({
                    ...prev,
                    semester: e.target.value === 'Genap' ? 'Genap' : 'Ganjil',
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>
        </form>
      )}

      {/* Data Guru */}
      {tab === 'guru' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddTeacherSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Tambah Data Guru</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Nama lengkap & gelar"
                aria-label="Nama guru"
                value={newTeacher.name}
                onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="NIP / NIY"
                aria-label="NIP guru"
                value={newTeacher.nip}
                onChange={(e) => setNewTeacher({ ...newTeacher, nip: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Mata pelajaran utama"
                aria-label="Mata pelajaran utama"
                value={newTeacher.subjectSpecialty}
                onChange={(e) => setNewTeacher({ ...newTeacher, subjectSpecialty: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                aria-label="Peran Dapodik"
                value={newTeacher.dapodikRole}
                onChange={(e) => setNewTeacher({ ...newTeacher, dapodikRole: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="Guru Mapel">Guru Mapel</option>
                <option value="Wali Kelas">Wali Kelas</option>
                <option value="Guru Wali">Guru Wali</option>
                <option value="Wakakur">Wakakur</option>
                <option value="Wakasis">Wakasis</option>
              </select>
              <input
                type="text"
                placeholder="Tugas tambahan Dapodik"
                aria-label="Tugas tambahan"
                value={newTeacher.additionalTask}
                onChange={(e) => setNewTeacher({ ...newTeacher, additionalTask: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={2}
                max={40}
                placeholder="JP / Minggu"
                aria-label="Jam mengajar per minggu"
                value={newTeacher.teachingHours}
                onChange={(e) =>
                  setNewTeacher({ ...newTeacher, teachingHours: Number(e.target.value) })
                }
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="text"
                placeholder="No. HP / WA"
                aria-label="Nomor HP guru"
                value={newTeacher.phone}
                onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer min-h-[40px]"
              >
                <Plus className="w-4 h-4" /> Tambah Guru
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama guru atau tugas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  exportRowsToExcel(
                    'data-guru-smk-nwdi',
                    'Data Guru',
                    filteredTeachers.map((t) => ({
                      Nama: t.name,
                      NIP: t.nip,
                      NUPTK: t.nuptk,
                      Mapel: t.subjectSpecialty,
                      Peran_Dapodik: t.dapodikRole,
                      Tugas_Tambahan: t.additionalTask,
                      JP: t.teachingHours,
                      Status: t.status,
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
                    <th className="px-4 py-3">Nama & NIP</th>
                    <th className="px-4 py-3">Mapel Utama</th>
                    <th className="px-4 py-3">Peran Dapodik</th>
                    <th className="px-4 py-3 text-right">JP</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{t.name}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">{t.nip || '-'}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{t.subjectSpecialty}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <p className="font-medium">{t.dapodikRole}</p>
                        <p className="text-xs text-slate-500">{t.additionalTask}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                        {t.teachingHours}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{t.status}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteTeacher(t.id)}
                          aria-label={`Hapus guru ${t.name}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Data Siswa */}
      {tab === 'siswa' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddStudentSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Tambah Data Siswa Baru</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Nama lengkap siswa"
                aria-label="Nama siswa"
                value={newStudent.name}
                onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="NISN (10 digit)"
                aria-label="NISN siswa"
                value={newStudent.nisn}
                onChange={(e) => setNewStudent({ ...newStudent, nisn: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
              />
              <select
                aria-label="Kelas siswa"
                value={newStudent.classId}
                onChange={(e) => setNewStudent({ ...newStudent, classId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {state.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.major}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Nama orang tua / wali"
                aria-label="Nama orang tua"
                value={newStudent.parentName}
                onChange={(e) => setNewStudent({ ...newStudent, parentName: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="No. WA orang tua"
                aria-label="WhatsApp orang tua"
                value={newStudent.parentPhone}
                onChange={(e) => setNewStudent({ ...newStudent, parentPhone: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
              />
              <input
                type="text"
                placeholder="Alamat"
                aria-label="Alamat siswa"
                value={newStudent.address}
                onChange={(e) => setNewStudent({ ...newStudent, address: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer min-h-[40px]"
              >
                <Plus className="w-4 h-4" /> Tambah Siswa
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama, NISN, atau kelas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  exportRowsToExcel(
                    'data-siswa-smk-nwdi',
                    'Data Siswa',
                    filteredStudents.map((s) => ({
                      NIS: s.nis,
                      NISN: s.nisn,
                      Nama: s.name,
                      Kelas: s.className,
                      Jurusan: s.major,
                      Orang_Tua: s.parentName,
                      WA_Orang_Tua: s.parentPhone,
                      Biometrik: s.biometricStatus,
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
                    <th className="px-4 py-3">Siswa & NISN</th>
                    <th className="px-4 py-3">Kelas & Jurusan</th>
                    <th className="px-4 py-3">Orang Tua / Wali</th>
                    <th className="px-4 py-3">Biometrik</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          NIS {s.nis} · NISN {s.nisn}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{s.className}</p>
                        <p className="text-xs text-slate-500">{s.major}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-800">{s.parentName}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">{s.parentPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <span className={s.biometricStatus === 'Terdaftar' ? 'text-emerald-800' : 'text-amber-700'}>
                          {s.biometricStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(s.id)}
                          aria-label={`Hapus siswa ${s.name}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Data Kelas */}
      {tab === 'kelas' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddClassSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Nama Kelas (cth: X RPL 1)"
              value={newClass.name}
              onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={newClass.level}
              onChange={(e) =>
                setNewClass({ ...newClass, level: e.target.value as ClassRoom['level'] })
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              <option value="X">Tingkat X</option>
              <option value="XI">Tingkat XI</option>
              <option value="XII">Tingkat XII</option>
            </select>
            <input
              type="text"
              placeholder="Kompetensi Keahlian"
              value={newClass.major}
              onChange={(e) => setNewClass({ ...newClass, major: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={newClass.homeroomTeacherId}
              onChange={(e) => setNewClass({ ...newClass, homeroomTeacherId: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {state.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Ruang (R.102)"
              value={newClass.room}
              onChange={(e) => setNewClass({ ...newClass, room: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
            >
              Tambah Kelas
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {state.classes.map((cls) => (
              <div key={cls.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold text-slate-900">{cls.name}</h3>
                  <span className="text-xs font-mono tabular-nums text-emerald-800 font-semibold">
                    {cls.studentCount}/{cls.capacity}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{cls.major}</p>
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                  <p>Wali Kelas: <span className="text-slate-800 font-medium">{cls.homeroomTeacherName}</span></p>
                  <p>Ruang: <span className="text-slate-800 font-medium">{cls.room}</span></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Mata Pelajaran */}
      {tab === 'mapel' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddSubjectSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Kode (PBO-11)"
              value={newSubject.code}
              onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
            />
            <input
              type="text"
              required
              placeholder="Nama Mata Pelajaran"
              value={newSubject.name}
              onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={newSubject.group}
              onChange={(e) =>
                setNewSubject({ ...newSubject, group: e.target.value as Subject['group'] })
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              <option value="Umum">Kelompok Umum</option>
              <option value="Kejuruan">Kelompok Kejuruan</option>
              <option value="Muatan Lokal">Muatan Lokal</option>
            </select>
            <input
              type="number"
              min={50}
              max={95}
              placeholder="KKM"
              value={newSubject.kkm}
              onChange={(e) => setNewSubject({ ...newSubject, kkm: Number(e.target.value) })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
            <select
              value={newSubject.teacherId}
              onChange={(e) => setNewSubject({ ...newSubject, teacherId: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {state.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
            >
              Tambah Mapel
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Mata Pelajaran</th>
                  <th className="px-4 py-3">Kelompok Dapodik</th>
                  <th className="px-4 py-3 text-right">KKM</th>
                  <th className="px-4 py-3 text-right">JP/Minggu</th>
                  <th className="px-4 py-3">Pengampu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.subjects.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-emerald-800">
                      {sub.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{sub.name}</td>
                    <td className="px-4 py-3 text-slate-600">{sub.group}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{sub.kkm}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{sub.hoursPerWeek}</td>
                    <td className="px-4 py-3 text-slate-700">{sub.teacherName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Jadwal Pelajaran */}
      {tab === 'jadwal' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddScheduleSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <select
              value={newSchedule.day}
              onChange={(e) =>
                setNewSchedule({ ...newSchedule, day: e.target.value as ScheduleItem['day'] })
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Jam ke- (Jam 1–2)"
              value={newSchedule.period}
              onChange={(e) => setNewSchedule({ ...newSchedule, period: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Waktu (07:15 – 08:45)"
              value={newSchedule.timeRange}
              onChange={(e) => setNewSchedule({ ...newSchedule, timeRange: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={newSchedule.classId}
              onChange={(e) => setNewSchedule({ ...newSchedule, classId: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={newSchedule.subjectId}
              onChange={(e) => setNewSchedule({ ...newSchedule, subjectId: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
            >
              Tambah Jadwal
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
              {['Semua', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setScheduleDay(day)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    scheduleDay === day
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Hari</th>
                    <th className="px-4 py-3">Jam & Waktu</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Mata Pelajaran</th>
                    <th className="px-4 py-3">Guru</th>
                    <th className="px-4 py-3">Ruang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSchedules.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.day}</td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {item.period} · {item.timeRange}
                      </td>
                      <td className="px-4 py-3 font-medium text-emerald-800">{item.className}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.subjectName}</td>
                      <td className="px-4 py-3 text-slate-700">{item.teacherName}</td>
                      <td className="px-4 py-3 text-slate-600">{item.room}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Rekap Kehadiran */}
      {tab === 'kehadiran' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Tingkat Hadir', val: `${attendanceSummary.attendanceRate}%`, color: 'text-emerald-800' },
              { label: 'Hadir', val: attendanceSummary.hadir, color: 'text-slate-900' },
              { label: 'Terlambat', val: attendanceSummary.terlambat, color: 'text-amber-700' },
              { label: 'Izin / Sakit', val: attendanceSummary.izin + attendanceSummary.sakit, color: 'text-slate-700' },
              { label: 'Alpha', val: attendanceSummary.alpha, color: 'text-red-700' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">{stat.label}</p>
                <p className={`text-2xl font-bold font-mono tabular-nums mt-1 ${stat.color}`}>
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Log Kehadiran Siswa</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportRowsToExcel(
                      'rekap-kehadiran-smk-nwdi',
                      'Kehadiran',
                      state.attendance.map((a) => ({
                        Tanggal: a.date,
                        Jam: a.period,
                        Siswa: a.studentName,
                        Kelas: a.className,
                        Mapel: a.subjectName,
                        Status: a.status,
                        Sumber: a.source,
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
                      filename: 'rekap-kehadiran-smk-nwdi',
                      title: 'Rekapitulasi Kehadiran Siswa',
                      subtitle: `TA ${state.identity.academicYear} · Semester ${state.identity.semester}`,
                      schoolName: state.identity.name,
                      columns: ['Tanggal', 'Siswa', 'Kelas', 'Mapel', 'Status', 'Sumber'],
                      rows: state.attendance.map((a) => [
                        a.date,
                        a.studentName,
                        a.className,
                        a.subjectName,
                        a.status,
                        a.source,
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
                    <th className="px-4 py-3">Tanggal & Jam</th>
                    <th className="px-4 py-3">Siswa</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Mapel</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Sumber</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.attendance.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {a.date} · {a.period}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{a.studentName}</td>
                      <td className="px-4 py-3 text-slate-700">{a.className}</td>
                      <td className="px-4 py-3 text-slate-600">{a.subjectName}</td>
                      <td className="px-4 py-3 font-semibold text-xs">
                        <span
                          className={
                            a.status === 'Hadir'
                              ? 'text-emerald-800'
                              : a.status === 'Alpha'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{a.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Nilai Siswa */}
      {tab === 'nilai' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveGrade}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Input / Perbarui Nilai Siswa</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              <select
                value={gradeForm.studentId}
                onChange={(e) => setGradeForm({ ...gradeForm, studentId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white lg:col-span-2"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className})
                  </option>
                ))}
              </select>
              <select
                value={gradeForm.subjectId}
                onChange={(e) => setGradeForm({ ...gradeForm, subjectId: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white lg:col-span-2"
              >
                {state.subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} (KKM {sub.kkm})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                max={100}
                placeholder="UH"
                aria-label="Nilai Ulangan Harian"
                value={gradeForm.uh}
                onChange={(e) => setGradeForm({ ...gradeForm, uh: Number(e.target.value) })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                max={100}
                placeholder="UTS"
                aria-label="Nilai UTS"
                value={gradeForm.uts}
                onChange={(e) => setGradeForm({ ...gradeForm, uts: Number(e.target.value) })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                max={100}
                placeholder="UAS"
                aria-label="Nilai UAS"
                value={gradeForm.uas}
                onChange={(e) => setGradeForm({ ...gradeForm, uas: Number(e.target.value) })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                max={100}
                placeholder="Praktek"
                aria-label="Nilai Praktek"
                value={gradeForm.praktek}
                onChange={(e) => setGradeForm({ ...gradeForm, praktek: Number(e.target.value) })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums lg:col-span-2"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer lg:col-span-2"
              >
                Simpan & Hitung Otomatis
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Siswa</th>
                  <th className="px-4 py-3">Mata Pelajaran</th>
                  <th className="px-4 py-3 text-right">UH</th>
                  <th className="px-4 py-3 text-right">UTS</th>
                  <th className="px-4 py-3 text-right">UAS</th>
                  <th className="px-4 py-3 text-right">Praktek</th>
                  <th className="px-4 py-3 text-right">Akhir</th>
                  <th className="px-4 py-3">Predikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.grades.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{g.studentName}</p>
                      <p className="text-xs text-slate-500">{g.className}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {g.subjectName} <span className="text-xs text-slate-400">(KKM {g.kkm})</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{g.uh}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{g.uts}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{g.uas}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{g.praktek}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold">
                      <span className={g.finalScore < g.kkm ? 'text-red-700' : 'text-emerald-800'}>
                        {g.finalScore}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-xs">
                      <span className={g.finalScore < g.kkm ? 'text-red-700' : 'text-emerald-800'}>
                        {g.predicate} · {g.finalScore < g.kkm ? 'Remedial' : 'Tuntas'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
