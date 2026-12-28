import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CheckCircle2, X } from 'lucide-react';
import {
  auth,
  logOutFirebase,
  registerWithEmail,
  resetPasswordByEmail,
  signInWithEmail,
  signInWithGoogle,
  testConnection,
} from './lib/firebase';
import {
  deleteWorkspaceRecord,
  loadWorkspaceSnapshot,
  saveSchoolIdentityToCloud,
  saveWorkspaceRecord,
  sendChatMessageToCloud,
  syncUserProfileToCloud,
} from './lib/firestoreSync';
import { INITIAL_SCHOOL_STATE, ROLE_LABELS } from './data/seedData';
import {
  getAllowedSectionOrFallback,
  getAllowedSubTab,
  getRolePolicy,
} from './utils/roleAccess';
import type {
  AchievementRecord,
  AttendanceRecord,
  CbtAttempt,
  CbtExam,
  CbtQuestion,
  CbtSubTab,
  ChatMessage,
  ClassRoom,
  CounselingNote,
  DutySchedule,
  GradeRecord,
  LessonJournal,
  ManajemenSubTab,
  MonitoringGuruSubTab,
  MonitoringSiswaSubTab,
  NavSection,
  NotificationLog,
  RoleType,
  ScheduleItem,
  SchoolDatabaseState,
  SchoolIdentity,
  Student,
  Subject,
  Teacher,
  UserAccount,
  ViolationRecord,
} from './types/school';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPortal } from './components/LoginPortal';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { SchoolManagementView } from './components/SchoolManagementView';
import { TeacherMonitoringView } from './components/TeacherMonitoringView';
import { StudentMonitoringView } from './components/StudentMonitoringView';
import { CbtView } from './components/CbtView';
import { ERaportView } from './components/ERaportView';
import { SettingsAccountsView } from './components/SettingsAccountsView';
import { OfflineIndicator } from './components/PWAInstallButton';

function MainApp() {
  const [schoolState, setSchoolState] = useState<SchoolDatabaseState>(INITIAL_SCHOOL_STATE);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [enteredWorkspace, setEnteredWorkspace] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  });
  const [activeRole, setActiveRole] = useState<RoleType>('admin');
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [manajemenTab, setManajemenTab] = useState<ManajemenSubTab>('identitas');
  const [monitoringGuruTab, setMonitoringGuruTab] = useState<MonitoringGuruSubTab>('wakakur');
  const [monitoringSiswaTab, setMonitoringSiswaTab] = useState<MonitoringSiswaSubTab>('absensi');
  const [cbtTab, setCbtTab] = useState<CbtSubTab>('dasbor');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const pendingRoleRef = useRef<RoleType | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
  };

  const syncRoleAccess = (role: RoleType, preferredSection?: NavSection) => {
    const policy = getRolePolicy(role);
    setActiveRole(role);
    setActiveSection((prev) => getAllowedSectionOrFallback(role, preferredSection ?? prev));
    if (policy.manajemenTabs.length > 0) {
      setManajemenTab((prev) => getAllowedSubTab(policy.manajemenTabs, prev));
    }
    if (policy.monitoringGuruTabs.length > 0) {
      setMonitoringGuruTab((prev) => getAllowedSubTab(policy.monitoringGuruTabs, prev));
    }
    if (policy.monitoringSiswaTabs.length > 0) {
      setMonitoringSiswaTab((prev) => getAllowedSubTab(policy.monitoringSiswaTabs, prev));
    }
    if (policy.cbtTabs.length > 0) {
      setCbtTab((prev) => getAllowedSubTab(policy.cbtTabs, prev));
    }
  };

  const handleNavigateSection = (section: NavSection) => {
    setActiveSection(getAllowedSectionOrFallback(activeRole, section));
  };

  const formatAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.';
    }
    if (code === 'auth/invalid-email') {
      return 'Format alamat email tidak valid.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'Email ini sudah terdaftar. Silakan gunakan tab Masuk.';
    }
    if (code === 'auth/weak-password') {
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Login Email/Kata Sandi belum diaktifkan di konsol autentikasi. Silakan gunakan Masuk dengan Akun Google.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Jendela login Google ditutup sebelum proses selesai.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Terlalu banyak percobaan login. Silakan tunggu beberapa saat.';
    }
    return err instanceof Error ? err.message : 'Proses autentikasi gagal. Silakan coba lagi.';
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Verify Firestore connection on boot and listen to Firebase Auth
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setEnteredWorkspace(true);
        const preferredRole = pendingRoleRef.current;
        pendingRoleRef.current = null;
        const derivedRole: RoleType =
          user.email === 'abck3907@gmail.com'
            ? (preferredRole ?? 'admin')
            : (preferredRole ?? activeRole);
        syncRoleAccess(derivedRole);
        try {
          await syncUserProfileToCloud(derivedRole, user.displayName || undefined);
          const cloudData = await loadWorkspaceSnapshot(INITIAL_SCHOOL_STATE);
          if (Object.keys(cloudData).length > 0) {
            setSchoolState((prev) => ({ ...prev, ...cloudData }));
          }
          notify(`Terhubung ke database cloud sebagai ${user.displayName || user.email}.`);
        } catch (err) {
          console.error('Gagal memuat data cloud:', err);
          notify('Mode cloud siap, namun beberapa data belum tersinkronisasi.');
        }
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (email: string, password: string, role: RoleType) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    pendingRoleRef.current = role;
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      pendingRoleRef.current = null;
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailRegister = async (
    email: string,
    password: string,
    displayName: string,
    role: RoleType,
  ) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    pendingRoleRef.current = role;
    try {
      await registerWithEmail(email, password, displayName);
    } catch (err) {
      pendingRoleRef.current = null;
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async (email: string): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await resetPasswordByEmail(email);
      setAuthNotice(`Tautan reset kata sandi telah dikirim ke ${email}. Silakan periksa kotak masuk Anda.`);
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      await logOutFirebase();
    }
    setFirebaseUser(null);
    setEnteredWorkspace(false);
    syncRoleAccess('admin', 'dashboard');
    notify('Anda telah keluar dari sistem.');
  };

  const persistRecord = (category: string, id: string, title: string, data: unknown) => {
    if (!firebaseUser) return;
    void saveWorkspaceRecord(category, id, title, data as Record<string, unknown>).catch((e) => {
      console.error('Cloud save error:', e);
    });
  };

  const removeCloudRecord = (category: string, id: string) => {
    if (!firebaseUser) return;
    void deleteWorkspaceRecord(category, id).catch((e) => {
      console.error('Cloud delete error:', e);
    });
  };

  // State updaters with optional cloud sync (ZERO localStorage!)
  const updateIdentity = (identity: SchoolIdentity) => {
    setSchoolState((prev) => ({ ...prev, identity }));
    if (firebaseUser) {
      void saveSchoolIdentityToCloud(identity).catch(console.error);
    }
  };

  const addTeacher = (teacher: Teacher) => {
    setSchoolState((prev) => ({ ...prev, teachers: [teacher, ...prev.teachers] }));
    persistRecord('teachers', teacher.id, teacher.name, teacher);
  };

  const deleteTeacher = (id: string) => {
    setSchoolState((prev) => ({ ...prev, teachers: prev.teachers.filter((t) => t.id !== id) }));
    removeCloudRecord('teachers', id);
    notify('Data guru dihapus.');
  };

  const updateTeacherStatus = (teacherId: string, status: Teacher['todayStatus']) => {
    setSchoolState((prev) => {
      const teachers = prev.teachers.map((t) =>
        t.id === teacherId
          ? {
              ...t,
              todayStatus: status,
              checkInTime: status === 'Hadir' ? new Date().toTimeString().slice(0, 5) : t.checkInTime,
            }
          : t,
      );
      const target = teachers.find((t) => t.id === teacherId);
      if (target) persistRecord('teachers', target.id, target.name, target);
      return { ...prev, teachers };
    });
  };

  const addStudent = (student: Student) => {
    setSchoolState((prev) => ({ ...prev, students: [student, ...prev.students] }));
    persistRecord('students', student.id, student.name, student);
  };

  const deleteStudent = (id: string) => {
    setSchoolState((prev) => ({ ...prev, students: prev.students.filter((s) => s.id !== id) }));
    removeCloudRecord('students', id);
    notify('Data siswa dihapus.');
  };

  const addClass = (cls: ClassRoom) => {
    setSchoolState((prev) => ({ ...prev, classes: [...prev.classes, cls] }));
    persistRecord('classes', cls.id, cls.name, cls);
  };

  const addSubject = (sub: Subject) => {
    setSchoolState((prev) => ({ ...prev, subjects: [...prev.subjects, sub] }));
    persistRecord('subjects', sub.id, sub.name, sub);
  };

  const addSchedule = (item: ScheduleItem) => {
    setSchoolState((prev) => ({ ...prev, schedules: [...prev.schedules, item] }));
    persistRecord('schedules', item.id, `${item.day} ${item.subjectName}`, item);
  };

  const recordAttendance = (rec: AttendanceRecord) => {
    setSchoolState((prev) => ({ ...prev, attendance: [rec, ...prev.attendance] }));
    persistRecord('attendance', rec.id, `${rec.studentName} - ${rec.status}`, rec);
  };

  const addJournal = (journal: LessonJournal) => {
    setSchoolState((prev) => ({ ...prev, journals: [journal, ...prev.journals] }));
    persistRecord('journals', journal.id, journal.topic, journal);
  };

  const approveJournal = (journalId: string) => {
    setSchoolState((prev) => {
      const journals = prev.journals.map((j) =>
        j.id === journalId ? { ...j, status: 'Disetujui' as const } : j,
      );
      const target = journals.find((j) => j.id === journalId);
      if (target) persistRecord('journals', target.id, target.topic, target);
      return { ...prev, journals };
    });
  };

  const addViolation = (rec: ViolationRecord) => {
    setSchoolState((prev) => ({ ...prev, violations: [rec, ...prev.violations] }));
    persistRecord('violations', rec.id, `${rec.studentName} - ${rec.category}`, rec);
  };

  const addAchievement = (rec: AchievementRecord) => {
    setSchoolState((prev) => ({ ...prev, achievements: [rec, ...prev.achievements] }));
    persistRecord('achievements', rec.id, rec.title, rec);
  };

  const addCounseling = (rec: CounselingNote) => {
    setSchoolState((prev) => ({ ...prev, counseling: [rec, ...prev.counseling] }));
    persistRecord('counseling', rec.id, rec.studentName, rec);
  };

  const addDuty = (rec: DutySchedule) => {
    setSchoolState((prev) => ({ ...prev, dutySchedules: [...prev.dutySchedules, rec] }));
    persistRecord('dutySchedules', rec.id, `${rec.day} - ${rec.teacherName}`, rec);
  };

  const addNotification = (log: NotificationLog) => {
    setSchoolState((prev) => ({ ...prev, notifications: [log, ...prev.notifications] }));
    persistRecord('notifications', log.id, `${log.category} - ${log.recipientName}`, log);
  };

  const addQuestion = (q: CbtQuestion) => {
    setSchoolState((prev) => ({ ...prev, questions: [...prev.questions, q] }));
    persistRecord('questions', q.id, q.prompt.slice(0, 100), q);
  };

  const addExam = (ex: CbtExam) => {
    setSchoolState((prev) => ({ ...prev, exams: [ex, ...prev.exams] }));
    persistRecord('exams', ex.id, ex.title, ex);
  };

  const upsertAttempt = (attempt: CbtAttempt) => {
    setSchoolState((prev) => {
      const idx = prev.attempts.findIndex((a) => a.id === attempt.id);
      const next = [...prev.attempts];
      if (idx >= 0) next[idx] = attempt;
      else next.unshift(attempt);
      return { ...prev, attempts: next };
    });
    persistRecord('attempts', attempt.id, attempt.studentName, attempt);
  };

  const toggleLockAttempt = (attemptId: string, locked: boolean) => {
    setSchoolState((prev) => {
      const attempts = prev.attempts.map((a) =>
        a.id === attemptId
          ? { ...a, locked, status: locked ? ('Terkunci' as const) : ('Mengerjakan' as const) }
          : a,
      );
      const target = attempts.find((a) => a.id === attemptId);
      if (target) persistRecord('attempts', target.id, target.studentName, target);
      return { ...prev, attempts };
    });
  };

  const upsertGrade = (grade: GradeRecord) => {
    setSchoolState((prev) => {
      const idx = prev.grades.findIndex(
        (g) => g.studentId === grade.studentId && g.subjectId === grade.subjectId,
      );
      const next = [...prev.grades];
      if (idx >= 0) next[idx] = grade;
      else next.push(grade);
      return { ...prev, grades: next };
    });
    persistRecord('grades', grade.id, `${grade.studentName} - ${grade.subjectName}`, grade);
  };

  const sendChat = (msg: ChatMessage) => {
    setSchoolState((prev) => ({ ...prev, chats: [...prev.chats, msg] }));
    if (firebaseUser) {
      void sendChatMessageToCloud(msg).catch(console.error);
    }
  };

  const addAccount = (acc: UserAccount) => {
    setSchoolState((prev) => ({ ...prev, accounts: [acc, ...prev.accounts] }));
    persistRecord('accounts', acc.id, acc.displayName, acc);
  };

  const updateAccount = (updated: UserAccount) => {
    setSchoolState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === updated.id ? updated : a)),
    }));
    persistRecord('accounts', updated.id, updated.displayName, updated);
  };

  const toggleAccountStatus = (id: string) => {
    setSchoolState((prev) => {
      const accounts = prev.accounts.map((a) =>
        a.id === id
          ? { ...a, status: a.status === 'aktif' ? ('nonaktif' as const) : ('aktif' as const) }
          : a,
      );
      const target = accounts.find((a) => a.id === id);
      if (target) persistRecord('accounts', target.id, target.displayName, target);
      return { ...prev, accounts };
    });
  };

  if (!enteredWorkspace) {
    return (
      <>
        <LoginPortal
          identity={schoolState.identity}
          onGoogleLogin={handleGoogleLogin}
          onEmailLogin={handleEmailLogin}
          onEmailRegister={handleEmailRegister}
          onPasswordReset={handlePasswordReset}
          onEnterWorkspace={(role) => {
            syncRoleAccess(role, 'dashboard');
            setEnteredWorkspace(true);
          }}
          authLoading={authLoading}
          authError={authError}
          authNotice={authNotice}
          onClearAuthFeedback={() => {
            setAuthError(null);
            setAuthNotice(null);
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={handleNavigateSection}
        logoUrl={schoolState.identity.logoUrl}
        manajemenTab={manajemenTab}
        onSelectManajemenTab={(subTab) => {
          setActiveSection('manajemen');
          setManajemenTab(subTab);
        }}
        monitoringGuruTab={monitoringGuruTab}
        onSelectMonitoringGuruTab={(subTab) => {
          setActiveSection('monitoring_guru');
          setMonitoringGuruTab(subTab);
        }}
        monitoringSiswaTab={monitoringSiswaTab}
        onSelectMonitoringSiswaTab={(subTab) => {
          setActiveSection('monitoring_siswa');
          setMonitoringSiswaTab(subTab);
        }}
        cbtTab={cbtTab}
        onSelectCbtTab={(subTab) => {
          setActiveSection('cbt');
          setCbtTab(subTab);
        }}
        activeRole={activeRole}
        onSwitchRole={(r) => syncRoleAccess(r)}
        userEmail={firebaseUser?.email ?? null}
        userDisplayName={firebaseUser?.displayName ?? ROLE_LABELS[activeRole]}
        isCloudSynced={!!firebaseUser}
        onGoogleLogin={handleGoogleLogin}
        onLogout={() => void handleLogout()}
      >
        {activeSection === 'dashboard' && (
          <DashboardView
            state={schoolState}
            activeRole={activeRole}
            onNavigate={handleNavigateSection}
          />
        )}
        {activeSection === 'manajemen' && (
          <SchoolManagementView
            state={schoolState}
            activeTab={manajemenTab}
            onUpdateIdentity={updateIdentity}
            onAddTeacher={addTeacher}
            onDeleteTeacher={deleteTeacher}
            onAddStudent={addStudent}
            onDeleteStudent={deleteStudent}
            onAddClass={addClass}
            onAddSubject={addSubject}
            onAddSchedule={addSchedule}
            onUpsertGrade={upsertGrade}
            onNotify={notify}
          />
        )}
        {activeSection === 'monitoring_guru' && (
          <TeacherMonitoringView
            state={schoolState}
            activeTab={monitoringGuruTab}
            onUpdateTeacherStatus={updateTeacherStatus}
            onAddJournal={addJournal}
            onApproveJournal={approveJournal}
            onAddCounseling={addCounseling}
            onNotify={notify}
          />
        )}
        {activeSection === 'monitoring_siswa' && (
          <StudentMonitoringView
            state={schoolState}
            activeRole={activeRole}
            activeTab={monitoringSiswaTab}
            onRecordAttendance={recordAttendance}
            onAddViolation={addViolation}
            onAddAchievement={addAchievement}
            onAddCounseling={addCounseling}
            onAddDuty={addDuty}
            onAddNotification={addNotification}
            onNotify={notify}
          />
        )}
        {activeSection === 'cbt' && (
          <CbtView
            state={schoolState}
            activeRole={activeRole}
            activeTab={cbtTab}
            onTabChange={setCbtTab}
            onAddQuestion={addQuestion}
            onAddExam={addExam}
            onUpsertAttempt={upsertAttempt}
            onToggleLockAttempt={toggleLockAttempt}
            onAddNotification={addNotification}
            onNotify={notify}
          />
        )}
        {activeSection === 'eraport' && (
          <ERaportView
            state={schoolState}
            activeRole={activeRole}
            onSendChat={sendChat}
            onAddNotification={addNotification}
            onNotify={notify}
          />
        )}
        {activeSection === 'pengaturan' && (
          <SettingsAccountsView
            state={schoolState}
            activeRole={activeRole}
            isCloudSynced={!!firebaseUser}
            userEmail={firebaseUser?.email ?? null}
            onAddAccount={addAccount}
            onUpdateAccount={updateAccount}
            onToggleAccountStatus={toggleAccountStatus}
            onSwitchRole={(r) => syncRoleAccess(r)}
            onGoogleLogin={handleGoogleLogin}
            onNotify={notify}
          />
        )}
      </AppShell>

      {toast && (
        <div
          className="no-print fixed bottom-20 lg:bottom-5 right-4 z-50 max-w-sm rounded-xl bg-slate-900 text-white px-4 py-3 text-xs sm:text-sm font-medium shadow-xl flex items-center gap-2.5"
          role="status"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <OfflineIndicator />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
