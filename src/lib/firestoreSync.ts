import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { ChatMessage, RoleType, SchoolDatabaseState, SchoolIdentity } from '../types/school';

const ALLOWED_ID_RE = /^[a-zA-Z0-9_-]+$/;
const sanitizeId = (raw: string): string => {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return ALLOWED_ID_RE.test(cleaned) && cleaned.length > 0 ? cleaned : `rec_${Date.now()}`;
};

export async function syncUserProfileToCloud(
  role: RoleType,
  displayName?: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const safeRole: RoleType =
      user.email === 'abck3907@gmail.com' ? 'admin' : role === 'admin' ? 'guru' : role;
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (displayName || user.displayName || 'Pengguna Sekolah').slice(0, 120),
        email: (user.email || 'user@smktinwdiwanasaba.sch.id').slice(0, 160),
        role: safeRole,
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          displayName: (displayName || user.displayName || snap.data().displayName || 'Pengguna').slice(0, 120),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSchoolIdentityToCloud(identity: SchoolIdentity): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const profileId = sanitizeId(identity.id || 'smk-ti-nwdi-wanasaba');
  const path = `school_profiles/${profileId}`;
  try {
    const payload: Record<string, unknown> = {
      id: profileId,
      name: identity.name.slice(0, 160),
      npsn: identity.npsn.slice(0, 20),
      accreditation: identity.accreditation.slice(0, 16),
      curriculum: identity.curriculum.slice(0, 100),
      address: identity.address.slice(0, 240),
      district: identity.district.slice(0, 120),
      province: identity.province.slice(0, 120),
      phone: identity.phone.slice(0, 40),
      email: identity.email.slice(0, 160),
      principalName: identity.principalName.slice(0, 140),
      principalNip: identity.principalNip.slice(0, 40),
      academicYear: identity.academicYear.slice(0, 40),
      semester: identity.semester === 'Genap' ? 'Genap' : 'Ganjil',
      ownerId: user.uid,
      updatedAt: serverTimestamp(),
    };
    if (identity.logoUrl !== undefined && identity.logoUrl.length <= 350000) {
      payload.logoUrl = identity.logoUrl;
    }
    if (identity.heroImageUrl !== undefined && identity.heroImageUrl.length <= 350000) {
      payload.heroImageUrl = identity.heroImageUrl;
    }
    await setDoc(doc(db, 'school_profiles', profileId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWorkspaceRecord(
  category: string,
  id: string,
  title: string,
  dataMap: Record<string, unknown>,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = sanitizeId(`${category}_${id}`);
  const path = `school_workspaces/${user.uid}/records/${safeId}`;
  try {
    const ref = doc(db, 'school_workspaces', user.uid, 'records', safeId);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        id: safeId,
        category: category.slice(0, 64),
        ownerId: user.uid,
        title: title.slice(0, 200),
        dataMap,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          title: title.slice(0, 200),
          category: category.slice(0, 64),
          dataMap,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWorkspaceRecord(category: string, id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = sanitizeId(`${category}_${id}`);
  const path = `school_workspaces/${user.uid}/records/${safeId}`;
  try {
    await deleteDoc(doc(db, 'school_workspaces', user.uid, 'records', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function sendChatMessageToCloud(msg: ChatMessage): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = sanitizeId(msg.id);
  const path = `school_workspaces/${user.uid}/chats/${safeId}`;
  const validRole =
    msg.senderRole === 'wali_kelas' ||
    msg.senderRole === 'orang_tua' ||
    msg.senderRole === 'admin'
      ? msg.senderRole
      : 'guru';
  try {
    await setDoc(doc(db, 'school_workspaces', user.uid, 'chats', safeId), {
      id: safeId,
      studentId: sanitizeId(msg.studentId),
      senderId: user.uid,
      senderName: msg.senderName.slice(0, 120),
      senderRole: validRole,
      message: msg.message.slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadWorkspaceSnapshot(
  fallback: SchoolDatabaseState,
): Promise<Partial<SchoolDatabaseState>> {
  const user = auth.currentUser;
  if (!user) return {};
  const recordsPath = `school_workspaces/${user.uid}/records`;
  const chatsPath = `school_workspaces/${user.uid}/chats`;

  try {
    const profileSnap = await getDoc(doc(db, 'school_profiles', 'smk-ti-nwdi-wanasaba'));
    const nextIdentity = profileSnap.exists()
      ? ({
          ...fallback.identity,
          ...profileSnap.data(),
        } as SchoolIdentity)
      : fallback.identity;

    const recQuery = query(collection(db, 'school_workspaces', user.uid, 'records'), limit(200));
    const recSnap = await getDocs(recQuery);

    const grouped: Record<string, Record<string, unknown>[]> = {};
    recSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const cat = String(data.category || '');
      const payload = data.dataMap as Record<string, unknown> | undefined;
      if (!cat || !payload) return;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(payload);
    });

    const chatQuery = query(collection(db, 'school_workspaces', user.uid, 'chats'), limit(100));
    const chatSnap = await getDocs(chatQuery);
    const chats: ChatMessage[] = [];
    chatSnap.forEach((docSnap) => {
      const d = docSnap.data();
      chats.push({
        id: String(d.id || docSnap.id),
        studentId: String(d.studentId || 's-1'),
        senderId: String(d.senderId || user.uid),
        senderName: String(d.senderName || 'Pengguna'),
        senderRole: (d.senderRole as ChatMessage['senderRole']) || 'guru',
        message: String(d.message || ''),
        createdAt:
          d.createdAt && typeof d.createdAt.toDate === 'function'
            ? d.createdAt.toDate().toISOString().slice(0, 16).replace('T', ' ')
            : new Date().toISOString().slice(0, 16).replace('T', ' '),
      });
    });

    const result: Partial<SchoolDatabaseState> = { identity: nextIdentity };
    if (grouped.teachers?.length) result.teachers = grouped.teachers as unknown as SchoolDatabaseState['teachers'];
    if (grouped.students?.length) result.students = grouped.students as unknown as SchoolDatabaseState['students'];
    if (grouped.classes?.length) result.classes = grouped.classes as unknown as SchoolDatabaseState['classes'];
    if (grouped.subjects?.length) result.subjects = grouped.subjects as unknown as SchoolDatabaseState['subjects'];
    if (grouped.schedules?.length) result.schedules = grouped.schedules as unknown as SchoolDatabaseState['schedules'];
    if (grouped.attendance?.length) result.attendance = grouped.attendance as unknown as SchoolDatabaseState['attendance'];
    if (grouped.journals?.length) result.journals = grouped.journals as unknown as SchoolDatabaseState['journals'];
    if (grouped.violations?.length) result.violations = grouped.violations as unknown as SchoolDatabaseState['violations'];
    if (grouped.achievements?.length) result.achievements = grouped.achievements as unknown as SchoolDatabaseState['achievements'];
    if (grouped.counseling?.length) result.counseling = grouped.counseling as unknown as SchoolDatabaseState['counseling'];
    if (grouped.dutySchedules?.length) result.dutySchedules = grouped.dutySchedules as unknown as SchoolDatabaseState['dutySchedules'];
    if (grouped.questions?.length) result.questions = grouped.questions as unknown as SchoolDatabaseState['questions'];
    if (grouped.exams?.length) result.exams = grouped.exams as unknown as SchoolDatabaseState['exams'];
    if (grouped.attempts?.length) result.attempts = grouped.attempts as unknown as SchoolDatabaseState['attempts'];
    if (grouped.grades?.length) result.grades = grouped.grades as unknown as SchoolDatabaseState['grades'];
    if (grouped.accounts?.length) result.accounts = grouped.accounts as unknown as SchoolDatabaseState['accounts'];
    if (grouped.notifications?.length) result.notifications = grouped.notifications as unknown as SchoolDatabaseState['notifications'];
    if (chats.length) result.chats = chats;

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${recordsPath} | ${chatsPath}`);
  }
}
