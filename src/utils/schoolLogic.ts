import type {
  AttendanceRecord,
  CbtQuestion,
  QuestionDifficulty,
  ViolationRecord,
} from '../types/school';

export interface WarningLetterInfo {
  level: 'Aman' | 'Pembinaan' | 'SP 1' | 'SP 2' | 'SP 3' | 'Panggilan Orang Tua';
  action: string;
  nextThreshold: number | null;
}

export function calculateViolationPoints(
  records: Pick<ViolationRecord, 'studentId' | 'points'>[],
  studentId: string,
): number {
  return records
    .filter((r) => r.studentId === studentId)
    .reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);
}

export function getWarningLetterLevel(points: number): WarningLetterInfo {
  if (points >= 100) {
    return {
      level: 'Panggilan Orang Tua',
      action: 'Pemanggilan resmi orang tua/wali dan sidang komite kedisiplinan',
      nextThreshold: null,
    };
  }
  if (points >= 75) {
    return {
      level: 'SP 3',
      action: 'Penerbitan Surat Peringatan 3 & pendampingan intensif BK',
      nextThreshold: 100,
    };
  }
  if (points >= 50) {
    return {
      level: 'SP 2',
      action: 'Penerbitan Surat Peringatan 2 & tembusan ke wali murid',
      nextThreshold: 75,
    };
  }
  if (points >= 25) {
    return {
      level: 'SP 1',
      action: 'Penerbitan Surat Peringatan 1 & pembinaan wali kelas',
      nextThreshold: 50,
    };
  }
  if (points > 0) {
    return {
      level: 'Pembinaan',
      action: 'Teguran lisan dan pencatatan pembinaan ringan',
      nextThreshold: 25,
    };
  }
  return {
    level: 'Aman',
    action: 'Kedisiplinan sangat baik, tidak ada pelanggaran aktif',
    nextThreshold: 25,
  };
}

export interface AttendanceSummary {
  total: number;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  alpha: number;
  attendanceRate: number;
}

export function calculateAttendanceStats(
  records: Pick<AttendanceRecord, 'status'>[],
): AttendanceSummary {
  const counts = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpha: 0 };
  for (const rec of records) {
    if (rec.status === 'Hadir') counts.hadir += 1;
    else if (rec.status === 'Terlambat') counts.terlambat += 1;
    else if (rec.status === 'Izin') counts.izin += 1;
    else if (rec.status === 'Sakit') counts.sakit += 1;
    else if (rec.status === 'Alpha') counts.alpha += 1;
  }
  const total = records.length;
  const attendanceRate =
    total === 0 ? 100 : Math.round(((counts.hadir + counts.terlambat) / total) * 1000) / 10;
  return { total, ...counts, attendanceRate };
}

export function calculateSubjectFinalGrade(
  uh: number,
  uts: number,
  uas: number,
  praktek: number,
): number {
  const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
  const weighted = clamp(uh) * 0.25 + clamp(uts) * 0.2 + clamp(uas) * 0.25 + clamp(praktek) * 0.3;
  return Math.round(weighted * 10) / 10;
}

export function getPredikat(
  score: number,
  kkm: number,
): { predicate: 'A' | 'B' | 'C' | 'D'; isBelowKkm: boolean; description: string } {
  if (score >= 90) {
    return {
      predicate: 'A',
      isBelowKkm: score < kkm,
      description: 'Menunjukkan penguasaan kompetensi sangat baik dan konsisten.',
    };
  }
  if (score >= 80) {
    return {
      predicate: 'B',
      isBelowKkm: score < kkm,
      description: 'Menunjukkan penguasaan kompetensi baik sesuai capaian belajar.',
    };
  }
  if (score >= kkm) {
    return {
      predicate: 'C',
      isBelowKkm: false,
      description: 'Telah mencapai ketuntasan minimal, perlu penguatan praktik terarah.',
    };
  }
  return {
    predicate: 'D',
    isBelowKkm: true,
    description: 'Belum mencapai KKM, memerlukan program remedial dan pendampingan.',
  };
}

export function calculateItemDifficulty(
  correctCount: number,
  totalAttempts: number,
): { index: number; label: QuestionDifficulty } {
  if (totalAttempts <= 0) {
    return { index: 0, label: 'Sedang' };
  }
  const index = Math.round((correctCount / totalAttempts) * 100) / 100;
  if (index > 0.7) return { index, label: 'Mudah' };
  if (index >= 0.3) return { index, label: 'Sedang' };
  return { index, label: 'Sulit' };
}

export function gradeCbtSubmission(
  questions: CbtQuestion[],
  answers: Record<string, string | number>,
): { score: number; earned: number; maxTotal: number; details: Array<{ questionId: string; earned: number; maxScore: number }> } {
  let earned = 0;
  let maxTotal = 0;
  const details: Array<{ questionId: string; earned: number; maxScore: number }> = [];

  for (const q of questions) {
    maxTotal += q.maxScore;
    const ans = answers[q.id];
    let itemScore = 0;

    if (q.type === 'PG') {
      if (typeof ans === 'number' && ans === q.correctIndex) {
        itemScore = q.maxScore;
      }
    } else if (typeof ans === 'string' && q.keywords && q.keywords.length > 0) {
      const normalized = ans.toLowerCase();
      const matched = q.keywords.filter((kw) => normalized.includes(kw.toLowerCase())).length;
      itemScore = Math.round((matched / q.keywords.length) * q.maxScore * 10) / 10;
    }

    earned += itemScore;
    details.push({ questionId: q.id, earned: itemScore, maxScore: q.maxScore });
  }

  const score = maxTotal === 0 ? 0 : Math.round((earned / maxTotal) * 1000) / 10;
  return { score, earned: Math.round(earned * 10) / 10, maxTotal, details };
}

export function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const result = [...items];
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  const nextRand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return '62' + digits.slice(1);
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return '62' + digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatAbsenceWhatsAppMessage(
  schoolName: string,
  parentName: string,
  studentName: string,
  className: string,
  date: string,
  status: string,
): string {
  return `Assalamu'alaikum Wr. Wb. Yth. Bapak/Ibu ${parentName}, kami menginformasikan dari ${schoolName} bahwa ananda ${studentName} (${className}) pada tanggal ${date} tercatat berstatus: ${status}. Mohon konfirmasi kepada wali kelas. Terima kasih.`;
}

export function formatBelowKkmWhatsAppMessage(
  schoolName: string,
  parentName: string,
  studentName: string,
  subjectName: string,
  score: number,
  kkm: number,
): string {
  return `Assalamu'alaikum Wr. Wb. Yth. Bapak/Ibu ${parentName}, pemberitahuan dari ${schoolName}: nilai mata pelajaran ${subjectName} ananda ${studentName} saat ini ${score} (di bawah KKM ${kkm}). Mohon dukungan pendampingan belajar menjelang remedial. Terima kasih.`;
}
