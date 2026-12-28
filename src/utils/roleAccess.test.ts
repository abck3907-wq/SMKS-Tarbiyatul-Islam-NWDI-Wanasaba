import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canAccessSection,
  getAllowedSectionOrFallback,
  getRolePolicy,
} from './roleAccess.ts';

test('admin has access to every section and submenu', () => {
  const policy = getRolePolicy('admin');
  assert.equal(policy.sections.length, 7);
  assert.equal(policy.manajemenTabs.length, 8);
  assert.equal(policy.monitoringGuruTabs.length, 9);
  assert.equal(policy.monitoringGuruTabs.indexOf('guru_bk'), policy.monitoringGuruTabs.indexOf('wakasis') + 1);
  assert.equal(policy.monitoringSiswaTabs.length, 7);
  assert.equal(policy.cbtTabs.length, 5);
});

test('kepala_sekolah only monitors guru and waka plus dashboard', () => {
  const policy = getRolePolicy('kepala_sekolah');
  assert.deepEqual(policy.sections, ['dashboard', 'monitoring_guru']);
  assert.ok(policy.monitoringGuruTabs.includes('wakakur'));
  assert.ok(policy.monitoringGuruTabs.includes('wakasis'));
  assert.equal(policy.monitoringGuruTabs.indexOf('guru_bk'), policy.monitoringGuruTabs.indexOf('wakasis') + 1);
  assert.ok(policy.monitoringGuruTabs.includes('kinerja'));
  assert.equal(canAccessSection('kepala_sekolah', 'manajemen'), false);
  assert.equal(canAccessSection('kepala_sekolah', 'pengaturan'), false);
});

test('wakakur only monitors guru, wali kelas, jurnal pelajaran, and siswa', () => {
  const policy = getRolePolicy('wakakur');
  assert.deepEqual(policy.sections, ['dashboard', 'monitoring_guru', 'monitoring_siswa']);
  assert.deepEqual(policy.monitoringGuruTabs, [
    'kinerja',
    'wali',
    'aktivitas',
    'absensi_jam',
    'jurnal',
  ]);
  assert.equal(policy.monitoringSiswaTabs.length, 7);
  assert.equal(canAccessSection('wakakur', 'manajemen'), false);
  assert.equal(canAccessSection('wakakur', 'cbt'), false);
  assert.equal(canAccessSection('wakakur', 'eraport'), false);
});

test('wali_kelas monitors class condition, homeroom students, and raport', () => {
  const policy = getRolePolicy('wali_kelas');
  assert.deepEqual(policy.sections, [
    'dashboard',
    'monitoring_guru',
    'monitoring_siswa',
    'eraport',
  ]);
  assert.equal(policy.homeroomClassName, 'XI TKJ 1');
  assert.deepEqual(policy.monitoringGuruTabs, ['wali', 'aktivitas', 'absensi_jam']);
  assert.equal(canAccessSection('wali_kelas', 'manajemen'), false);
});

test('guru only monitors students in learning process', () => {
  const policy = getRolePolicy('guru');
  assert.deepEqual(policy.sections, ['dashboard', 'monitoring_guru', 'monitoring_siswa']);
  assert.deepEqual(policy.monitoringGuruTabs, ['absensi_jam', 'jurnal']);
  assert.deepEqual(policy.monitoringSiswaTabs, ['absensi', 'prestasi']);
  assert.equal(canAccessSection('guru', 'pengaturan'), false);
  assert.equal(getAllowedSectionOrFallback('guru', 'manajemen'), 'dashboard');
});
