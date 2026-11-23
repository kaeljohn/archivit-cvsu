import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { Modal } from './Modal';
import { buildCitations } from '../utils/citationUtils';

export function CitationModal({ isOpen, onClose, capstone }) {
  const { showToast } = useToast();
  const [format, setFormat] = useState('apa');
  const [copied, setCopied] = useState(false);

  const citations = useMemo(() => buildCitations(capstone), [capstone]);
  const activeText = citations[format] || citations.apa;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      showToast(`Copied ${format.toUpperCase()} citation.`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cite This Study" maxWidth="620px">
      <div className="form-stack">
        <div className="filter-tabs" role="tablist" aria-label="Citation format">
          {[
            { id: 'apa', label: 'APA 7th' },
            { id: 'ieee', label: 'IEEE' },
            { id: 'bibtex', label: 'BibTeX' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={format === tab.id}
              className={`filter-tab${format === tab.id ? ' is-active' : ''}`}
              onClick={() => {
                setFormat(tab.id);
                setCopied(false);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <pre className="citation-box">
          <code>{activeText}</code>
        </pre>

        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={handleCopy}>
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            <span>{copied ? 'Copied to Clipboard' : 'Copy Citation'}</span>
          </button>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
