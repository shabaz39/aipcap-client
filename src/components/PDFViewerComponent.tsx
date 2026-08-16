import { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Configure PDF.js worker
const pdfWorkerVersion = '3.11.174';
const pdfWorkerUrl = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfWorkerVersion}/pdf.worker.min.js`;
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PDFViewerProps {
  file: File;
  onTextSelect?: (text: string) => void;
}

export function PDFViewer({ file, onTextSelect }: PDFViewerProps) {
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [textLayer, setTextLayer] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1.5);

  useEffect(() => {
    const loadPDF = async () => {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
      } catch (error) {
        console.error('Error loading PDF:', error);
      }
    };

    loadPDF();
  }, [file]);

  useEffect(() => {
    if (!pdfDoc || !canvas || !textLayer) return;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        const viewport = page.getViewport({ scale });

        // Set canvas dimensions
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        // Render PDF page
        const context = canvas.getContext('2d');
        if (!context) return;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        await page.render(renderContext).promise;

        // Clear text layer
        textLayer.innerHTML = '';
        textLayer.style.width = `${viewport.width}px`;
        textLayer.style.height = `${viewport.height}px`;

        // Render text layer
        const textContent = await page.getTextContent();
        const textLayerParams = {
          textContentSource: textContent,
          container: textLayer,
          viewport: viewport,
          textDivs: [] as HTMLElement[],
        };
        
        pdfjsLib.renderTextLayer(textLayerParams);

        // Add text selection handling
        if (onTextSelect) {
          const handleSelection = () => {
            const selection = window.getSelection();
            const selectedText = selection?.toString().trim();
            if (selectedText) {
              onTextSelect(selectedText);
            }
          };

          textLayer.addEventListener('mouseup', handleSelection);
          return () => textLayer.removeEventListener('mouseup', handleSelection);
        }
      } catch (error) {
        console.error('Error rendering page:', error);
      }
    };

    renderPage();
  }, [pdfDoc, currentPage, canvas, textLayer, scale, onTextSelect]);

  return (
    <div className="relative w-full h-full overflow-auto bg-gray-100">
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 p-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium">
            Page {currentPage} of {numPages}
          </span>
          <button
            onClick={() => setCurrentPage(Math.min(numPages, currentPage + 1))}
            disabled={currentPage >= numPages}
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale(Math.max(0.5, scale - 0.25))}
            className="px-2 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded"
          >
            -
          </button>
          <span className="text-sm font-medium">{Math.round(scale * 100)}%</span>
          <button
            onClick={() => setScale(Math.min(3, scale + 0.25))}
            className="px-2 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded"
          >
            +
          </button>
        </div>
      </div>
      <div className="flex justify-center p-4">
        <div className="relative inline-block shadow-lg">
          <canvas
            ref={setCanvas}
            className="bg-white"
          />
          <div
            ref={setTextLayer}
            className="absolute top-0 left-0 text-transparent"
            style={{
              lineHeight: 1,
              userSelect: 'text',
              cursor: 'text',
            }}
          />
        </div>
      </div>
    </div>
  );
}