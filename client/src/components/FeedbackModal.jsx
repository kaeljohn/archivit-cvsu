import { AlertCircle, AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { Modal } from './Modal';

const TONE_META = {
  success: {
    icon: <CheckCircle2 size={20} aria-hidden="true" />,
    iconClass: 'feedback-icon-success',
  },
  error: {
    icon: <AlertCircle size={20} aria-hidden="true" />,
    iconClass: 'feedback-icon-error',
  },
  warning: {
    icon: <AlertTriangle size={20} aria-hidden="true" />,
    iconClass: 'feedback-icon-warning',
  },
  confirm: {
    icon: <HelpCircle size={20} aria-hidden="true" />,
    iconClass: 'feedback-icon-confirm',
  },
};

export function FeedbackModal({
  isOpen,
  onClose,
  tone = 'success',
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  confirmVariant = 'primary',
  onConfirm,
  busy = false,
}) {
  const meta = TONE_META[tone] || TONE_META.success;

  function handleConfirm() {
    if (onConfirm) {
      onConfirm();
    } else {
      onClose();
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          {(tone === 'confirm' || onConfirm) && (
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={onClose}
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            className={`btn btn-${confirmVariant === 'danger' ? 'danger' : 'primary'}`}
            disabled={busy}
            onClick={handleConfirm}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="feedback-modal-content">
        <span className={`feedback-icon-inline ${meta.iconClass}`}>{meta.icon}</span>
        <p className="feedback-message">{message}</p>
      </div>
    </Modal>
  );
}
