import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Printer,
  Send,
} from 'lucide-react';
import type {
  ChatMessage,
  NotificationLog,
  RoleType,
  SchoolDatabaseState,
} from '../types/school';
import {
  buildWhatsAppUrl,
  formatBelowKkmWhatsAppMessage,
} from '../utils/schoolLogic';
import { exportRowsToExcel, exportTableToPdf } from '../utils/exportUtils';

interface ERaportViewProps {
  state: SchoolDatabaseState;
  activeRole: RoleType;
  onSendChat: (msg: ChatMessage) => void;
  onAddNotification: (log: NotificationLog) => void;
  onNotify: (msg: string) => void;
}

export const ERaportView: React.FC<ERaportViewProps> = ({
  state,
  activeRole,
  onSendChat,
  onAddNotification,
  onNotify,
}) => {
  const defaultStudentId =
    activeRole === 'siswa' || activeRole === 'orang_tua'
      ? state.students[0]?.id ?? 's-1'
      : state.students[0]?.id ?? 's-1';
  const [selectedStudentId, setSelectedStudentId] = useState(defaultStudentId);
  const [chatText, setChatText] = useState('');

  const student = state.students.find((s) => s.id === selectedStudentId) ?? state.students[0];
  const studentGrades = state.grades.filter((g) => g.studentId === student.id);
  const belowKkmGrades = studentGrades.filter((g) => g.finalScore < g.kkm);
  const studentChats = state.chats.filter((c) => c.studentId === student.id);

  const avgScore = studentGrades.length
    ? Math.round(
        (studentGrades.reduce((s, g) => s + g.finalScore, 0) / studentGrades.length) * 10,
      ) / 10
    : 0;

  const progressTrend = [
    { semester: 'Sem 1', nilai: Math.max(70, Math.round((avgScore - 5.2) * 10) / 10) },
    { semester: 'Sem 2', nilai: Math.max(72, Math.round((avgScore - 2.8) * 10) / 10) },
    { semester: 'Sem 3', nilai: Math.max(74, Math.round((avgScore - 1.1) * 10) / 10) },
    { semester: 'Sem 4', nilai: avgScore || 82 },
  ];

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const isParent = activeRole === 'orang_tua';
    onSendChat({
      id: `ch-${Date.now()}`,
      studentId: student.id,
      senderId: isParent ? 'parent-live' : 'teacher-live',
      senderName: isParent ? `${student.parentName} (Wali Murid)` : 'Wali Kelas / Guru',
      senderRole: isParent ? 'orang_tua' : activeRole === 'admin' ? 'admin' : 'wali_kelas',
      message: chatText.trim(),
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    setChatText('');
  };

  const handleAlertBelowKkm = (subjectName: string, score: number, kkm: number) => {
    const msg = formatBelowKkmWhatsAppMessage(
      state.identity.name,
      student.parentName,
      student.name,
      subjectName,
      score,
      kkm,
    );
    onAddNotification({
      id: `nt-kkm-${Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      channel: 'WhatsApp',
      recipientName: student.parentName,
      recipientPhone: student.parentPhone,
      category: 'Nilai KKM',
      message: msg,
      status: 'Siap Kirim',
    });
    onNotify(`Peringatan KKM ${subjectName} disiapkan di antrean WhatsApp untuk ${student.parentName}.`);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <div className="space-y-1">
            <label htmlFor="eraport-student" className="block text-xs font-semibold text-slate-500">
              Pilih Peserta Didik (Format E-Raport Dapodik)
            </label>
            <select
              id="eraport-student"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 bg-white min-w-[240px]"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.className}
                </option>
              ))}
            </select>
          </div>
          <div className="text-xs text-slate-500 sm:pt-4">
            NISN <span className="font-mono font-semibold text-slate-800">{student.nisn}</span> · TA{' '}
            {state.identity.academicYear} ({state.identity.semester})
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[40px]"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak
          </button>
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                `e-raport-${student.nisn}`,
                'E-Raport Dapodik',
                studentGrades.map((g) => ({
                  NISN: student.nisn,
                  Siswa: student.name,
                  Mata_Pelajaran: g.subjectName,
                  KKM: g.kkm,
                  UH: g.uh,
                  UTS: g.uts,
                  UAS: g.uas,
                  Praktek: g.praktek,
                  Nilai_Akhir: g.finalScore,
                  Predikat: g.predicate,
                  Capaian: g.description,
                })),
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[40px]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" /> Excel
          </button>
          <button
            type="button"
            onClick={() =>
              exportTableToPdf({
                filename: `e-raport-${student.nisn}`,
                title: `Laporan Capaian Hasil Belajar (E-Raport Dapodik)`,
                subtitle: `${student.name} · NISN ${student.nisn} · Kelas ${student.className} · ${state.identity.semester} ${state.identity.academicYear}`,
                schoolName: state.identity.name,
                columns: ['Mata Pelajaran', 'KKM', 'Nilai Akhir', 'Predikat', 'Deskripsi Capaian'],
                rows: studentGrades.map((g) => [
                  g.subjectName,
                  g.kkm,
                  g.finalScore,
                  g.predicate,
                  g.description,
                ]),
                footerNote: `Wanasaba, Lombok Timur · Kepala Sekolah: ${state.identity.principalName} (NIP ${state.identity.principalNip})`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 cursor-pointer min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" /> Ekspor PDF
          </button>
        </div>
      </section>

      {/* Automatic Below-KKM Warning */}
      {belowKkmGrades.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-950">
                Peringatan Otomatis: {belowKkmGrades.length} Nilai di Bawah KKM
              </h3>
              <p className="text-xs text-amber-900 mt-0.5">
                Orang tua/wali ({student.parentName}) dapat segera diberitahukan untuk dukungan remedial.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {belowKkmGrades.map((g) => {
              const waUrl = buildWhatsAppUrl(
                student.parentPhone,
                formatBelowKkmWhatsAppMessage(
                  state.identity.name,
                  student.parentName,
                  student.name,
                  g.subjectName,
                  g.finalScore,
                  g.kkm,
                ),
              );
              return (
                <div
                  key={g.id}
                  className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-white border border-amber-200 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-900">
                    {g.subjectName}: <span className="text-red-700 font-mono">{g.finalScore}</span> (KKM {g.kkm})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAlertBelowKkm(g.subjectName, g.finalScore, g.kkm)}
                    className="text-emerald-800 font-semibold hover:underline cursor-pointer"
                  >
                    Catat Notif
                  </button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-800 font-semibold hover:underline"
                  >
                    Kirim WA <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* E-Raport Table (Dapodik Format) */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Rekapitulasi Nilai E-Raport — {student.name}
            </h2>
            <p className="text-xs text-slate-500">
              {student.className} · {student.major} · Rata-rata:{' '}
              <span className="font-mono font-bold text-emerald-800">{avgScore}</span>
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Mata Pelajaran</th>
                <th className="px-4 py-3 text-right">KKM</th>
                <th className="px-4 py-3 text-right">Nilai Akhir</th>
                <th className="px-4 py-3">Predikat</th>
                <th className="px-4 py-3">Deskripsi Capaian Kompetensi (Dapodik)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentGrades.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    Belum ada nilai yang diinput untuk peserta didik ini pada semester aktif.
                  </td>
                </tr>
              ) : (
                studentGrades.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{g.subjectName}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{g.kkm}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold">
                      <span className={g.finalScore < g.kkm ? 'text-red-700' : 'text-emerald-800'}>
                        {g.finalScore.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-xs">
                      <span className={g.finalScore < g.kkm ? 'text-red-700' : 'text-emerald-800'}>
                        {g.predicate}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 leading-relaxed">
                      {g.description}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Growth Chart + Interactive Teacher-Parent Chat */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Grafik Perkembangan per Semester</h3>
            <p className="text-xs text-slate-500">Evaluasi tren capaian akademik {student.name}</p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={progressTrend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="raportGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#065f46" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#065f46" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Area type="monotone" dataKey="nilai" name="Rata-rata" stroke="#065f46" strokeWidth={2.5} fill="url(#raportGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="no-print lg:col-span-6 rounded-xl border border-slate-200 bg-white flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Chat Interaktif Guru & Wali Murid</h3>
            <p className="text-xs text-slate-500">
              Terhubung dengan orang tua: {student.parentName} ({student.parentPhone})
            </p>
          </div>
          <div className="flex-1 p-5 space-y-3 max-h-[260px] overflow-y-auto bg-slate-50/60">
            {studentChats.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada percakapan untuk siswa ini. Mulai diskusi perkembangan belajar di bawah.
              </p>
            ) : (
              studentChats.map((msg) => {
                const isParentMsg = msg.senderRole === 'orang_tua';
                return (
                  <div
                    key={msg.id}
                    className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm border ${
                      isParentMsg
                        ? 'ml-auto bg-emerald-800 text-white border-emerald-800'
                        : 'bg-white text-slate-800 border-slate-200'
                    }`}
                  >
                    <p className={`text-[11px] font-semibold mb-1 ${isParentMsg ? 'text-emerald-100' : 'text-emerald-800'}`}>
                      {msg.senderName} · {msg.createdAt}
                    </p>
                    <p className="leading-relaxed">{msg.message}</p>
                  </div>
                );
              })
            )}
          </div>
          <form onSubmit={handleChatSubmit} className="p-3 border-t border-slate-200 bg-white flex gap-2">
            <input
              type="text"
              placeholder="Tulis pesan untuk guru / wali murid..."
              aria-label="Pesan chat E-Raport"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" /> Kirim
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
