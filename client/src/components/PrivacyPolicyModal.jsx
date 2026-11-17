import { ShieldCheck } from 'lucide-react';
import { Modal } from './Modal';
import { PrivacyPolicyContent } from './PrivacyPolicyContent';

export function PrivacyPolicyModal({ isOpen, onClose, onAccept }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="RA 10173 Privacy Notice & Terms of Service"
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
          {onAccept && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onAccept();
                onClose();
              }}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              <span>I Accept &amp; Close</span>
            </button>
          )}
        </>
      }
    >
      <PrivacyPolicyContent />
    </Modal>
  );
}
