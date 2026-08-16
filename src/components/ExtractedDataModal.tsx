import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as pdfjsLib from 'pdfjs-dist';
import { X, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { cn } from '../lib/utils';
import type { ElementResponse } from '../types/api';

const pdfWorkerVersion = '3.11.174';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfWorkerVersion}/pdf.worker.min.js`;

const TYPE_COLORS: Record<string, { border: string; bg: string; badge: string }> = {
  header: { border: 'border-purple-500', bg: 'bg-purple-400/20', badge: 'bg-purple-100 text-purple-700' },
  footer: { border: 'border-gray-500', bg: 'bg-gray-400/20', badge: 'bg-gray-100 text-gray-700' },
  table: { border: 'border-green-500', bg: 'bg-green-400/20', badge: 'bg-green-100 text-green-700' },
  image: { border: 'border-amber-500', bg: 'bg-amber-400/20', badge: 'bg-amber-100 text-amber-700' },
  form: { border: 'border-pink-500', bg: 'bg-pink-400/20', badge: 'bg-pink-100 text-pink-700' },
  text: { border: 'border-blue-500', bg: 'bg-blue-400/20', badge: 'bg-blue-100 text-blue-700' },
};

function colorsFor(type: string) {
  return TYPE_COLORS[type] || TYPE_COLORS.text;
}

interface ExtractedDataModalProps {
  fileName: string;
  file?: File;
  elements: ElementResponse[];
  onClose: () => void;
}

export function ExtractedDataModal({ fileName, file, elements, onClose }: ExtractedDataModalProps) {
  const isPdf = file?.type === 'application/pdf' || file?.name.toLowerCase().endsWith('.pdf');

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [pageHeightPts, setPageHeightPts] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const listItemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    if (!isPdf || !file) return;
    let cancelled = false;

    file.arrayBuffer().then(async (buf) => {
      const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
      if (cancelled) return;
      setPdfDoc(pdf);
      setNumPages(pdf.numPages);
    });

    return () => {
      cancelled = true;
    };
  }, [file, isPdf]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    (async () => {
      const page = await pdfDoc.getPage(currentPage);
      const unscaled = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale });
      if (cancelled) return;

      setPageHeightPts(unscaled.height);

      const canvas = canvasRef.current!;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const context = canvas.getContext('2d');
      if (!context) return;

      await page.render({ canvasContext: context, viewport }).promise;
    })();

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, currentPage, scale]);

  const pageElements = elements
    .filter((el) => el.page_number === currentPage)
    .sort((a, b) => a.element_index - b.element_index);

  const handleSelect = (el: ElementResponse) => {
    setSelectedId(el.id);
    if (el.page_number !== currentPage) {
      setCurrentPage(el.page_number);
    }
    listItemRefs.current.get(el.id)?.scrollIntoView({ block: 'nearest' });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-5 w-5 text-gray-500 shrink-0" />
            <span className="font-medium text-gray-800 truncate">{fileName}</span>
            <span className="text-sm text-gray-500 shrink-0">— {elements.length} extracted elements</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 flex min-h-0">
          {/* Document view */}
          <div className="flex-1 flex flex-col bg-gray-100 min-w-0">
            {isPdf ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage <= 1}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-medium">Page {currentPage} of {numPages || '…'}</span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                      disabled={currentPage >= numPages}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setScale((s) => Math.max(0.5, s - 0.2))} className="px-2 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded">-</button>
                    <span className="text-xs text-gray-500 w-10 text-center">{Math.round(scale * 100)}%</span>
                    <button onClick={() => setScale((s) => Math.min(3, s + 0.2))} className="px-2 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded">+</button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto flex justify-center p-4">
                  <div className="relative inline-block shadow-lg bg-white h-fit">
                    <canvas ref={canvasRef} />
                    {pageHeightPts > 0 &&
                      pageElements.map((el) => {
                        if (!el.bbox) return null;
                        const { l, t, r, b } = el.bbox;
                        const colors = colorsFor(el.element_type);
                        const isSelected = el.id === selectedId;
                        return (
                          <div
                            key={el.id}
                            onClick={() => handleSelect(el)}
                            title={el.content ?? undefined}
                            className={cn(
                              'absolute border-2 cursor-pointer transition-colors',
                              colors.border,
                              isSelected ? 'bg-yellow-300/40 border-yellow-500 z-10' : colors.bg
                            )}
                            style={{
                              left: l * scale,
                              top: (pageHeightPts - t) * scale,
                              width: (r - l) * scale,
                              height: (t - b) * scale,
                            }}
                          />
                        );
                      })}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500 text-sm p-8 text-center">
                No visual preview for this file type — showing extracted content only.
              </div>
            )}
          </div>

          {/* Elements list */}
          <div className="w-96 border-l border-gray-200 flex flex-col min-h-0">
            <div className="px-3 py-2 border-b border-gray-200 text-sm font-medium text-gray-700">
              Extracted Elements
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {elements
                .slice()
                .sort((a, b) => a.element_index - b.element_index)
                .map((el) => {
                  const colors = colorsFor(el.element_type);
                  const isSelected = el.id === selectedId;
                  return (
                    <button
                      key={el.id}
                      ref={(node) => {
                        if (node) listItemRefs.current.set(el.id, node);
                        else listItemRefs.current.delete(el.id);
                      }}
                      onClick={() => handleSelect(el)}
                      className={cn(
                        'w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors',
                        isSelected && 'bg-yellow-50'
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn('text-xs px-1.5 py-0.5 rounded font-medium capitalize', colors.badge)}>
                          {el.element_type}
                        </span>
                        <span className="text-xs text-gray-400">page {el.page_number}</span>
                        {el.extraction_confidence != null && (
                          <span className="text-xs text-gray-400 ml-auto">
                            {(el.extraction_confidence * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 line-clamp-2">{el.content || '(no text)'}</p>
                    </button>
                  );
                })}
              {elements.length === 0 && (
                <div className="p-4 text-sm text-gray-500 text-center">No elements extracted.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
