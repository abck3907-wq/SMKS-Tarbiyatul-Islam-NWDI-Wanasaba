import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAttendanceStats,
  calculateItemDifficulty,
  calculateSubjectFinalGrade,
  calculateViolationPoints,
  formatAbsenceWhatsAppMessage,
  formatBelowKkmWhatsAppMessage,
  getPredikat,
  getWarningLetterLevel,
  gradeCbtSubmission,
  normalizeWhatsAppPhone,
  shuffleWithSeed,
} from './schoolLogic';
import type { CbtQuestion } from '../types/school';

test('violation points accumulation and automatic SP levels', () => {
  const logs = [
    { studentId: 's1', points: 10 },
    { studentId: 's1', points: 20 },
    { studentId: 's2', points: 5 },
  ];
  assert.equal(calculateViolationPoints(logs, 's1'), 30);
  assert.equal(calculateViolationPoints(logs, 's2'), 5);
  assert.equal(getWarningLetterLevel(0).level, 'Aman');
  assert.equal(getWarningLetterLevel(15).level, 'Pembinaan');
  assert.equal(getWarningLetterLevel(30).level, 'SP 1');
  assert.equal(getWarningLetterLevel(55).level, 'SP 2');
  assert.equal(getWarningLetterLevel(80).level, 'SP 3');
  assert.equal(getWarningLetterLevel(100).level, 'Panggilan Orang Tua');
});

test('attendance summary calculates percentage accurately', () => {
  const summary = calculateAttendanceStats([
    { status: 'Hadir' },
    { status: 'Hadir' },
    { status: 'Terlambat' },
    { status: 'Alpha' },
  ]);
  assert.equal(summary.total, 4);
  assert.equal(summary.hadir, 2);
  assert.equal(summary.terlambat, 1);
  assert.equal(summary.alpha, 1);
  assert.equal(summary.attendanceRate, 75);
});

test('subject final grade and KKM predicate evaluation', () => {
  const score = calculateSubjectFinalGrade(80, 75, 85, 90);
  assert.equal(score, 83.3);
  assert.equal(getPredikat(92, 75).predicate, 'A');
  assert.equal(getPredikat(83.3, 75).predicate, 'B');
  assert.equal(getPredikat(75, 75).isBelowKkm, false);
  assert.equal(getPredikat(68, 75).isBelowKkm, true);
  assert.equal(getPredikat(68, 75).predicate, 'D');
});

test('CBT item difficulty classification', () => {
  assert.equal(calculateItemDifficulty(8, 10).label, 'Mudah');
  assert.equal(calculateItemDifficulty(5, 10).label, 'Sedang');
  assert.equal(calculateItemDifficulty(2, 10).label, 'Sulit');
});

test('CBT auto-grading handles multiple choice and keyword essays', () => {
  const questions: CbtQuestion[] = [
    {
      id: 'q1',
      subjectId: 'sub1',
      subjectName: 'TKJ',
      difficulty: 'Mudah',
      type: 'PG',
      prompt: 'Protokol alamat IP otomatis?',
      options: ['HTTP', 'DHCP', 'FTP', 'SSH'],
      correctIndex: 1,
      maxScore: 50,
    },
    {
      id: 'q2',
      subjectId: 'sub1',
      subjectName: 'TKJ',
      difficulty: 'Sedang',
      type: 'Esai',
      prompt: 'Jelaskan fungsi router',
      keywords: ['jaringan', 'paket'],
      maxScore: 50,
    },
  ];
  const result = gradeCbtSubmission(questions, {
    q1: 1,
    q2: 'Router menghubungkan dua jaringan dan meneruskan paket data.',
  });
  assert.equal(result.score, 100);
  assert.equal(result.earned, 100);

  const partial = gradeCbtSubmission(questions, {
    q1: 0,
    q2: 'Menghubungkan jaringan berbeda',
  });
  assert.equal(partial.earned, 25);
  assert.equal(partial.score, 25);
});

test('deterministic shuffle preserves all elements', () => {
  const items = [1, 2, 3, 4, 5];
  const a = shuffleWithSeed(items, 42);
  const b = shuffleWithSeed(items, 42);
  assert.deepEqual(a, b);
  assert.equal(a.length, items.length);
  assert.deepEqual([...a].sort(), [1, 2, 3, 4, 5]);
});

test('WhatsApp normalization and message formatting', () => {
  assert.equal(normalizeWhatsAppPhone('0819-1234-5678'), '6281912345678');
  const absMsg = formatAbsenceWhatsAppMessage(
    'SMK TI NWDI Wanasaba',
    'H. Ahmad',
    'Rizky Pratama',
    'XI TKJ 1',
    '2026-12-28',
    'Alpha',
  );
  assert.match(absMsg, /Rizky Pratama/);
  assert.match(absMsg, /Alpha/);

  const kkmMsg = formatBelowKkmWhatsAppMessage(
    'SMK TI NWDI Wanasaba',
    'H. Ahmad',
    'Rizky Pratama',
    'Matematika',
    68,
    75,
  );
  assert.match(kkmMsg, /di bawah KKM 75/);
});
