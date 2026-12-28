import {
  CBT_TABS,
  MANAJEMEN_TABS,
  MONITORING_GURU_TABS,
  MONITORING_SISWA_TABS,
  type CbtSubTab,
  type ManajemenSubTab,
  type MonitoringGuruSubTab,
  type MonitoringSiswaSubTab,
  type NavSection,
  type RoleType,
} from '../types/school';

export interface RoleAccessPolicy {
  sections: NavSection[];
  manajemenTabs: ManajemenSubTab[];
  monitoringGuruTabs: MonitoringGuruSubTab[];
  monitoringSiswaTabs: MonitoringSiswaSubTab[];
  cbtTabs: CbtSubTab[];
  scopeLabel: string;
  scopeDescription: string;
  homeroomClassName?: string;
}

const ALL_SECTIONS: NavSection[] = [
  'dashboard',
  'manajemen',
  'monitoring_guru',
  'monitoring_siswa',
  'cbt',
  'eraport',
  'pengaturan',
];

export const DEFAULT_HOMEROOM_CLASS = 'XI TKJ 1';

export const ROLE_ACCESS_POLICIES: Record<RoleType, RoleAccessPolicy> = {
  admin: {
    sections: ALL_SECTIONS,
    manajemenTabs: MANAJEMEN_TABS.map((t) => t.id),
    monitoringGuruTabs: MONITORING_GURU_TABS.map((t) => t.id),
    monitoringSiswaTabs: MONITORING_SISWA_TABS.map((t) => t.id),
    cbtTabs: CBT_TABS.map((t) => t.id),
    scopeLabel: 'Akses Penuh Administrator',
    scopeDescription:
      'Memantau dan mengelola seluruh modul: Manajemen Sekolah, Monitoring Guru, Monitoring Siswa, CBT Ujian, E-Raport, dan Pengaturan Akun.',
  },
  kepala_sekolah: {
    sections: ['dashboard', 'monitoring_guru'],
    manajemenTabs: [],
    monitoringGuruTabs: [
      'wakakur',
      'wakasis',
      'guru_bk',
      'kinerja',
      'wali',
      'aktivitas',
      'absensi_jam',
      'jurnal',
      'dapodik',
    ],
    monitoringSiswaTabs: [],
    cbtTabs: [],
    scopeLabel: 'Monitoring Guru & Waka',
    scopeDescription:
      'Menampilkan pengawasan kinerja Waka Kurikulum, Waka Kesiswaan, Wali Kelas, kehadiran harian guru, jurnal mengajar, dan tugas Dapodik.',
  },
  wakakur: {
    sections: ['dashboard', 'monitoring_guru', 'monitoring_siswa'],
    manajemenTabs: [],
    monitoringGuruTabs: ['kinerja', 'wali', 'aktivitas', 'absensi_jam', 'jurnal'],
    monitoringSiswaTabs: MONITORING_SISWA_TABS.map((t) => t.id),
    cbtTabs: [],
    scopeLabel: 'Waka Kurikulum',
    scopeDescription:
      'Memantau kinerja guru, wali kelas, jurnal pelajaran di kelas, absensi per jam, serta perkembangan seluruh siswa.',
  },
  wakasis: {
    sections: ['dashboard', 'monitoring_guru', 'monitoring_siswa'],
    manajemenTabs: [],
    monitoringGuruTabs: ['wakasis', 'guru_bk', 'kinerja', 'absensi_jam'],
    monitoringSiswaTabs: MONITORING_SISWA_TABS.map((t) => t.id),
    cbtTabs: [],
    scopeLabel: 'Waka Kesiswaan',
    scopeDescription:
      'Memantau kedisiplinan dan absensi guru harian secara real-time, pelanggaran tata tertib, prestasi, piket, serta kehadiran siswa.',
  },
  wali_kelas: {
    sections: ['dashboard', 'monitoring_guru', 'monitoring_siswa', 'eraport'],
    manajemenTabs: [],
    monitoringGuruTabs: ['wali', 'aktivitas', 'absensi_jam'],
    monitoringSiswaTabs: ['absensi', 'pelanggaran', 'prestasi', 'bk', 'whatsapp'],
    cbtTabs: [],
    scopeLabel: `Wali Kelas · ${DEFAULT_HOMEROOM_CLASS}`,
    scopeDescription: `Memantau keadaan kelas, aktivitas pembelajaran, kehadiran, catatan karakter/BK, notifikasi wali murid, dan E-Raport anak didik kelas ${DEFAULT_HOMEROOM_CLASS}.`,
    homeroomClassName: DEFAULT_HOMEROOM_CLASS,
  },
  guru: {
    sections: ['dashboard', 'monitoring_guru', 'monitoring_siswa'],
    manajemenTabs: [],
    monitoringGuruTabs: ['absensi_jam', 'jurnal'],
    monitoringSiswaTabs: ['absensi', 'prestasi'],
    cbtTabs: [],
    scopeLabel: 'Pembelajaran Siswa',
    scopeDescription:
      'Memantau siswa dalam proses pembelajaran melalui absensi per jam pelajaran, jurnal mengajar harian, kehadiran kelas, dan prestasi belajar.',
  },
  siswa: {
    sections: ['dashboard', 'cbt', 'eraport'],
    manajemenTabs: [],
    monitoringGuruTabs: [],
    monitoringSiswaTabs: [],
    cbtTabs: ['ujian_siswa'],
    scopeLabel: 'Ruang Siswa',
    scopeDescription:
      'Mengikuti ujian CBT dalam mode aman serta memantau capaian nilai E-Raport pribadi.',
  },
  orang_tua: {
    sections: ['dashboard', 'monitoring_siswa', 'eraport'],
    manajemenTabs: [],
    monitoringGuruTabs: [],
    monitoringSiswaTabs: ['absensi', 'pelanggaran', 'prestasi', 'bk', 'whatsapp'],
    cbtTabs: [],
    scopeLabel: 'Portal Orang Tua / Wali',
    scopeDescription:
      'Memantau kehadiran, kedisiplinan, prestasi, E-Raport anak, serta berkomunikasi langsung dengan guru dan wali kelas.',
  },
};

export function getRolePolicy(role: RoleType): RoleAccessPolicy {
  return ROLE_ACCESS_POLICIES[role];
}

export function canAccessSection(role: RoleType, section: NavSection): boolean {
  return ROLE_ACCESS_POLICIES[role].sections.includes(section);
}

export function getAllowedSectionOrFallback(
  role: RoleType,
  current: NavSection,
): NavSection {
  const allowed = ROLE_ACCESS_POLICIES[role].sections;
  return allowed.includes(current) ? current : (allowed[0] ?? 'dashboard');
}

export function getAllowedSubTab<T extends string>(
  allowed: readonly T[],
  current: T,
): T {
  return allowed.includes(current) ? current : allowed[0];
}
