import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, ShieldAlert, X } from 'lucide-react';

interface FaceVerifyModalProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  onVerified: () => void;
}

export const FaceVerifyModal: React.FC<FaceVerifyModalProps> = ({
  title,
  subtitle,
  onClose,
  onVerified,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraNote('Perangkat tidak memiliki akses kamera langsung. Gunakan tombol verifikasi simulasi biometrik.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraActive(true);
        }
      } catch {
        setCameraNote('Izin kamera belum diberikan atau tidak ditemukan. Anda tetap dapat menyelesaikan verifikasi identitas simulasi.');
      }
    };
    void startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleScan = () => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      setVerified(true);
      setTimeout(() => {
        onVerified();
      }, 650);
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup verifikasi wajah"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            {!cameraActive && (
              <div className="text-center text-slate-300 px-6 space-y-2">
                <Camera className="w-10 h-10 mx-auto text-emerald-400" />
                <p className="text-xs leading-relaxed">
                  {cameraNote || 'Menghubungkan ke kamera depan...'}
                </p>
              </div>
            )}
            <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-emerald-400/80 rounded-xl" />
            {verified && (
              <div className="absolute inset-0 bg-emerald-900/80 flex flex-col items-center justify-center text-white gap-2">
                <CheckCircle2 className="w-10 h-10" />
                <p className="text-sm font-semibold">Identitas Terverifikasi</p>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
            <ShieldAlert className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
            <span>
              Pastikan wajah berada di tengah bingkai dengan pencahayaan cukup. Data kamera tidak
              disimpan di penyimpanan lokal peramban.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[40px]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleScan}
              disabled={verifying || verified}
              className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors cursor-pointer disabled:opacity-60 min-h-[40px]"
            >
              {verifying ? 'Memindai Wajah...' : verified ? 'Terverifikasi' : 'Pindai & Verifikasi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
