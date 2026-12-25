import { AlertTriangle, Loader2 } from 'lucide-react';
import Modal from './Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  tone?: 'danger' | 'warning';
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'ยืนยันการลบ',
  cancelLabel = 'ยกเลิก',
  isLoading = false,
  tone = 'danger',
}: ConfirmDialogProps) {
  const iconBg =
    tone === 'danger'
      ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400'
      : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400';

  const confirmBtn =
    tone === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white shadow-red-500/20'
      : 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-sm"
      footer={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 h-11 rounded-xl text-sm font-semibold shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${confirmBtn}`}
          >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span>{confirmLabel}</span>
          </button>
        </div>
      }
    >
      <div className="flex flex-col items-center text-center py-2">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${iconBg}`}>
          <AlertTriangle size={28} />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
      </div>
    </Modal>
  );
}
