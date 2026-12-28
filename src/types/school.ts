export type RoleType =
  | 'admin'
  | 'kepala_sekolah'
  | 'wakakur'
  | 'wakasis'
  | 'wali_kelas'
  | 'guru'
  | 'siswa'
  | 'orang_tua';

export type NavSection =
  | 'dashboard'
  | 'manajemen'
  | 'monitoring_guru'
  | 'monitoring_siswa'
  | 'cbt'
  | 'eraport'
  | 'pengaturan';

export type ManajemenSubTab =
  | 'identitas'
  | 'guru'
  | 'siswa'
  | 'kelas'
  | 'mapel'
  | 'jadwal'
  | 'kehadiran'
  | 'nilai';

export const MANAJEMEN_TABS: Array<{ id: ManajemenSubTab; label: string }> = [
  { id: 'identitas', label: 'Identitas Sekolah' },
  { id: 'guru', label: 'Data Guru' },
  { id: 'siswa', label: 'Data Siswa' },
  { id: 'kelas', label: 'Data Kelas' },
  { id: 'mapel', label: 'Mata Pelajaran' },
  { id: 'jadwal', label: 'Jadwal Pelajaran' },
  { id: 'kehadiran', label: 'Rekap Kehadiran' },
  { id: 'nilai', label: 'Nilai Siswa' },
];

export type MonitoringGuruSubTab =
  | 'wakakur'
  | 'wakasis'
  | 'guru_bk'
  | 'kinerja'
  | 'wali'
  | 'aktivitas'
  | 'absensi_jam'
  | 'jurnal'
  | 'dapodik';

export const MONITORING_GURU_TABS: Array<{ id: MonitoringGuruSubTab; label: string }> = [
  { id: 'wakakur', label: 'Wakakur' },
  { id: 'wakasis', label: 'Waka Kesiswaan' },
  { id: 'guru_bk', label: 'Guru BK' },
  { id: 'kinerja', label: 'Rekap Kinerja' },
  { id: 'wali', label: 'Wali Kelas & Guru Wali' },
  { id: 'aktivitas', label: 'Aktivitas Kelas' },
  { id: 'absensi_jam', label: 'Absensi per Jam' },
  { id: 'jurnal', label: 'Jurnal Mengajar' },
  { id: 'dapodik', label: 'Tugas Dapodik' },
];

export type MonitoringSiswaSubTab =
  | 'absensi'
  | 'pelanggaran'
  | 'prestasi'
  | 'bk'
  | 'piket'
  | 'whatsapp'
  | 'biometrik';

export const MONITORING_SISWA_TABS: Array<{ id: MonitoringSiswaSubTab; label: string }> = [
  { id: 'absensi', label: 'Absensi & Statistik' },
  { id: 'pelanggaran', label: 'Pelanggaran & SP' },
  { id: 'prestasi', label: 'Prestasi' },
  { id: 'bk', label: 'Karakter & BK' },
  { id: 'piket', label: 'Jadwal Piket' },
  { id: 'whatsapp', label: 'Notifikasi WA' },
  { id: 'biometrik', label: 'Sidik Jari / Wajah' },
];

export type CbtSubTab = 'dasbor' | 'bank' | 'ujian_siswa' | 'pengawas' | 'analitik';

export const CBT_TABS: Array<{ id: CbtSubTab; label: string }> = [
  { id: 'dasbor', label: 'Dasbor CBT Guru' },
  { id: 'bank', label: 'Bank Soal & Acak' },
  { id: 'ujian_siswa', label: 'Mode Ujian Aman (Siswa)' },
  { id: 'pengawas', label: 'Pengawasan Real-Time' },
  { id: 'analitik', label: 'Analitik & Tingkat Kesulitan' },
];

export interface SchoolIdentity {
  id: string;
  name: string;
  npsn: string;
  accreditation: string;
  curriculum: string;
  foundation: string;
  address: string;
  district: string;
  province: string;
  phone: string;
  email: string;
  website: string;
  principalName: string;
  principalNip: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  logoUrl?: string;
  heroImageUrl?: string;
}

export interface UserAccount {
  id: string;
  displayName: string;
  email: string;
  username: string;
  role: RoleType;
  phone: string;
  status: 'aktif' | 'nonaktif';
  linkedStudentId?: string;
  linkedTeacherId?: string;
  classLabel?: string;
}

export interface Teacher {
  id: string;
  nip: string;
  nuptk: string;
  name: string;
  gender: 'L' | 'P';
  subjectSpecialty: string;
  dapodikRole: string; // Wakakur, Wakasis, Wali Kelas, Guru Wali, Guru Mapel
  additionalTask: string;
  teachingHours: number; // JP per minggu (Dapodik target >= 24 JP)
  phone: string;
  email: string;
  status: 'PNS' | 'PPPK' | 'GTY' | 'GTT';
  attendanceRate: number;
  lateCount: number;
  performanceScore: number;
  todayStatus: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Belum Absen';
  checkInTime?: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
  classId: string;
  className: string;
  major: string;
  parentName: string;
  parentPhone: string; // WhatsApp format e.g. 62819...
  parentEmail: string;
  address: string;
  status: 'Aktif' | 'Pindah' | 'Lulus';
  biometricStatus: 'Terdaftar' | 'Belum';
}

export interface ClassRoom {
  id: string;
  name: string;
  level: 'X' | 'XI' | 'XII';
  major: string;
  homeroomTeacherId: string;
  homeroomTeacherName: string;
  room: string;
  capacity: number;
  studentCount: number;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  group: 'Umum' | 'Kejuruan' | 'Muatan Lokal';
  kkm: number;
  hoursPerWeek: number;
  teacherId: string;
  teacherName: string;
}

export interface ScheduleItem {
  id: string;
  day: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  period: string;
  timeRange: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  room: string;
}

export type AttendanceStatus = 'Hadir' | 'Sakit' | 'Izin' | 'Alpha' | 'Terlambat';

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  period: string; // Jam ke-1 s/d 2 or Harian
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  subjectName: string;
  status: AttendanceStatus;
  source: 'Manual' | 'Sidik Jari' | 'Wajah';
  note?: string;
}

export interface LessonJournal {
  id: string;
  date: string;
  teacherId: string;
  teacherName: string;
  classId: string;
  className: string;
  subjectName: string;
  period: string;
  topic: string;
  activitySummary: string;
  presentCount: number;
  absentCount: number;
  status: 'Disetujui' | 'Menunggu Verifikasi';
}

export interface ViolationRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  className: string;
  category: 'Ringan' | 'Sedang' | 'Berat';
  description: string;
  points: number;
  reportedBy: string;
}

export interface AchievementRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  className: string;
  title: string;
  level: 'Sekolah' | 'Kecamatan' | 'Kabupaten' | 'Provinsi' | 'Nasional';
  award: string;
}

export interface CounselingNote {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  className: string;
  characterAspect: 'Kedisiplinan' | 'Religius' | 'Sosial' | 'Akademik' | 'Kemandirian';
  summary: string;
  followUp: string;
  counselorName: string;
}

export interface DutySchedule {
  id: string;
  day: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  shift: 'Pagi' | 'Siang';
  teacherName: string;
  area: string;
  notes: string;
}

export interface BiometricDevice {
  id: string;
  name: string;
  type: 'Sidik Jari' | 'Pengenalan Wajah';
  location: string;
  status: 'Terhubung' | 'Perlu Sinkron';
  lastSync: string;
  enrolledCount: number;
}

export type QuestionDifficulty = 'Mudah' | 'Sedang' | 'Sulit';

export interface CbtQuestion {
  id: string;
  subjectId: string;
  subjectName: string;
  difficulty: QuestionDifficulty;
  type: 'PG' | 'Esai';
  prompt: string;
  options?: string[];
  correctIndex?: number; // for PG
  keywords?: string[]; // for Essay auto-scoring
  maxScore: number;
}

export interface CbtExam {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  className: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  questionCount: number;
  randomizeQuestions: boolean;
  requireFaceVerify: boolean;
  secureLockEnabled: boolean;
  status: 'Akan Datang' | 'Berlangsung' | 'Selesai';
  teacherName: string;
}

export interface CbtAttempt {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  className: string;
  startedAt: string;
  faceVerified: boolean;
  tabSwitchCount: number;
  locked: boolean;
  progress: number; // 0..100
  score?: number;
  status: 'Mengerjakan' | 'Terkunci' | 'Selesai';
  answers?: Record<string, string | number>;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  semester: string;
  kkm: number;
  uh: number;
  uts: number;
  uas: number;
  praktek: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  description: string;
}

export interface ChatMessage {
  id: string;
  studentId: string;
  senderId: string;
  senderName: string;
  senderRole: 'guru' | 'wali_kelas' | 'orang_tua' | 'admin';
  message: string;
  createdAt: string;
}

export interface NotificationLog {
  id: string;
  timestamp: string;
  channel: 'WhatsApp' | 'Aplikasi';
  recipientName: string;
  recipientPhone: string;
  category: 'Absensi' | 'Nilai KKM' | 'Jadwal Ujian' | 'Pelanggaran';
  message: string;
  status: 'Siap Kirim' | 'Terkirim';
}

export interface SchoolDatabaseState {
  identity: SchoolIdentity;
  accounts: UserAccount[];
  teachers: Teacher[];
  students: Student[];
  classes: ClassRoom[];
  subjects: Subject[];
  schedules: ScheduleItem[];
  attendance: AttendanceRecord[];
  journals: LessonJournal[];
  violations: ViolationRecord[];
  achievements: AchievementRecord[];
  counseling: CounselingNote[];
  dutySchedules: DutySchedule[];
  biometricDevices: BiometricDevice[];
  questions: CbtQuestion[];
  exams: CbtExam[];
  attempts: CbtAttempt[];
  grades: GradeRecord[];
  chats: ChatMessage[];
  notifications: NotificationLog[];
}
