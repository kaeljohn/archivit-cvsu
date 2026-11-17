import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, FileText, Lock } from 'lucide-react';
import { fetchManuscriptArrayBuffer } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { pdfjsLib } from '../utils/pdfUtils';

export function PdfPagePreview({
  file = null,
  capstoneId = null,
  previewOnly = false,
  maxPreviewPages = null,
  titleLabel = 'Manuscript Document Preview',
}) {
  const canvasRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;

    async function loadPdf() {
      if (!file && !capstoneId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const buffer = file
          ? await file.arrayBuffer()
          : await fetchManuscriptArrayBuffer(capstoneId, { preview: previewOnly });

        if (cancelled) return;
        loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
        const loadedDoc = await loadingTask.promise;
        if (cancelled) {
          loadingTask.destroy().catch(() => {});
          return;
        }
        setPdfDoc(loadedDoc);
        setTotalPages(loadedDoc.numPages);
        setCurrentPage(1);
      } catch (err) {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to render PDF manuscript preview.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [file, capstoneId, previewOnly]);

  const effectiveTotalPages =
    maxPreviewPages && totalPages > 0 ? Math.min(totalPages, maxPreviewPages) : totalPages;
  const safeCurrentPage =
    effectiveTotalPages > 0 ? Math.min(currentPage, effectiveTotalPages) : currentPage;

  useEffect(() => {
    let renderTask = null;
    let cancelled = false;

    async function renderCurrentPage() {
      if (
        !pdfDoc ||
        !canvasRef.current ||
        safeCurrentPage < 1 ||
        safeCurrentPage > effectiveTotalPages
      ) {
        return;
      }
      try {
        const page = await pdfDoc.getPage(safeCurrentPage);
        if (cancelled || !canvasRef.current) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const containerWidth = canvasRef.current.parentElement?.clientWidth || 680;
        const targetWidth = Math.min(760, Math.max(280, containerWidth - 24));
        const scale = (targetWidth / baseViewport.width) * (window.devicePixelRatio > 1 ? 1.5 : 1.15);
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${targetWidth}px`;
        canvas.style.height = `${Math.round((viewport.height / viewport.width) * targetWidth)}px`;

        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          setError('Unable to render this PDF page.');
        }
      }
    }

    renderCurrentPage();
    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, safeCurrentPage, effectiveTotalPages]);

  if (!file && !capstoneId) return null;

  return (
    <div className="pdf-preview-shell">
      <div className="pdf-preview-bar">
        <div className="pdf-preview-meta">
          {previewOnly || maxPreviewPages ? (
            <Lock size={15} aria-hidden="true" />
          ) : (
            <FileText size={15} aria-hidden="true" />
          )}
          <strong>{titleLabel}</strong>
          {effectiveTotalPages > 0 && (
            <span className="mono-metric field-hint">
              ({effectiveTotalPages} {effectiveTotalPages === 1 ? 'page' : 'pages'} visible
              {maxPreviewPages && totalPages > maxPreviewPages
                ? ` of ${totalPages} total`
                : ''}
              )
            </span>
          )}
        </div>

        {effectiveTotalPages > 1 && (
          <div className="pdf-pager">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={safeCurrentPage <= 1 || loading}
              onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
              aria-label="Previous PDF page"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span>Prev</span>
            </button>
            <span className="mono-metric text-xs">
              {safeCurrentPage} / {effectiveTotalPages}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={safeCurrentPage >= effectiveTotalPages || loading}
              onClick={() => setCurrentPage(Math.min(effectiveTotalPages, safeCurrentPage + 1))}
              aria-label="Next PDF page"
            >
              <span>Next</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="pdf-loading-state">
          <Eye size={18} aria-hidden="true" />
          <span>Rendering PDF pages...</span>
        </div>
      ) : error ? (
        <div className="pdf-canvas-stage">
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        </div>
      ) : (
        <div className="pdf-canvas-stage">
          <canvas ref={canvasRef} className="pdf-canvas" />
        </div>
      )}
    </div>
  );
}
