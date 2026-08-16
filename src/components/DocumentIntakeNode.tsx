import { useCallback, useEffect, useState } from 'react';
import { Handle, Position } from 'reactflow';
import { useDropzone } from 'react-dropzone';
import { FileText, Upload, Loader2, AlertCircle, Brain, Settings, X, CheckCircle2, Table, FileStack, Image as ImageIcon, Eye } from 'lucide-react';
import { cn } from '../lib/utils';
import { analyzeDocument, uploadDocumentToBackend, pollBackendDocument, BackendApiError } from '../lib/api';
import type { DocumentWithElements } from '../types/api';
import { ExtractedDataModal } from './ExtractedDataModal';

export interface DocumentAnalysis {
  fileName: string;
  fileType: string;
  fileSize: number;
  wordCount: number;
  pageCount?: number;
  tables?: number;
  backend: BackendProcessingState;
}

export type BackendProcessingState =
  | { status: 'processing'; startedAt: number }
  | { status: 'completed'; document: DocumentWithElements }
  | { status: 'failed'; error: string };

function ElapsedTime({ startedAt }: { startedAt: number }) {
  const [elapsedSec, setElapsedSec] = useState(() => Math.floor((Date.now() - startedAt) / 1000));

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt]);

  const minutes = Math.floor(elapsedSec / 60);
  const seconds = elapsedSec % 60;
  return (
    <span>{minutes > 0 ? `${minutes}m ` : ''}{seconds}s elapsed</span>
  );
}

interface DocumentIntakeNodeProps {
  data: {
    label: string;
    onFileUpload?: (files: File[]) => void;
    onConfigurePrompt?: (document: { name: string; content: string; type: string; originalFile?: File }) => void;
    onDataUpdate?: (nodeId: string, data: {
      analyses: DocumentAnalysis[];
      documentContents: Array<[string, { content: string; type: string; file?: File }]>;
    }) => void;
    savedData?: {
      analyses: DocumentAnalysis[];
      documentContents: Array<[string, { content: string; type: string; file?: File }]>;
    };
    onDelete?: () => void;
  };
  id: string;
}

export function DocumentIntakeNode({ data, id }: DocumentIntakeNodeProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [analyses, setAnalyses] = useState<DocumentAnalysis[]>(
    data.savedData?.analyses || []
  );
  const [error, setError] = useState<string | null>(null);
  const [documentContents, setDocumentContents] = useState<Map<string, { content: string; type: string; file?: File }>>(
    new Map(data.savedData?.documentContents || [])
  );
  const [viewingElementsFor, setViewingElementsFor] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setIsProcessing(true);
    setError(null);

    try {
      // Create a new map to track updates
      const updatedContents = new Map(documentContents);

      // Patches a single file's backend status in local state AND notifies the
      // parent (App.tsx), which is what propagates document ids to downstream
      // nodes like Compliance Check. Without the second half of this, the node's
      // own UI updates fine but the parent never learns processing finished.
      const patchAnalysisBackend = (fileName: string, backend: DocumentAnalysis['backend']) => {
        setAnalyses((prev) => {
          const next = prev.map((a) => (a.fileName === fileName ? { ...a, backend } : a));
          data.onDataUpdate?.(id, {
            analyses: next,
            documentContents: Array.from(updatedContents.entries())
          });
          return next;
        });
      };

      // Kick off backend upload+processing for every file up front, then
      // extract local text (for the prompt editor) while those run.
      const backendUploads = acceptedFiles.map((file) =>
        uploadDocumentToBackend(file).catch(
          (err) => err instanceof BackendApiError ? err : new BackendApiError(String(err))
        )
      );

      const results = await Promise.all(
        acceptedFiles.map(async (file, index) => {
          const result = await analyzeDocument(file);

          updatedContents.set(file.name, {
            content: result.content || '',
            type: file.type,
            file: file
          });

          const entry: DocumentAnalysis = {
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            wordCount: result.summary?.wordCount || 0,
            pageCount: result.summary?.pageCount,
            tables: result.summary?.tables,
            backend: { status: 'processing', startedAt: Date.now() }
          };

          // Resolve the backend upload for this file, then start polling
          // its processing status in the background and patch state in place.
          backendUploads[index].then((upload) => {
            if (upload instanceof BackendApiError) {
              patchAnalysisBackend(file.name, { status: 'failed', error: upload.message });
              return;
            }

            pollBackendDocument(upload.document_id)
              .then((document) => {
                patchAnalysisBackend(
                  file.name,
                  document.processing_status === 'completed'
                    ? { status: 'completed', document }
                    : { status: 'failed', error: document.processing_error || 'Processing failed' }
                );
              })
              .catch((err: unknown) => {
                patchAnalysisBackend(file.name, {
                  status: 'failed',
                  error: err instanceof Error ? err.message : String(err)
                });
              });
          });

          return entry;
        })
      );

      // Update state with the new contents
      setDocumentContents(updatedContents);
      setAnalyses(results);
      data.onFileUpload?.(acceptedFiles);

      // Update parent component with the data
      data.onDataUpdate?.(id, {
        analyses: results,
        documentContents: Array.from(updatedContents.entries())
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to process files';
      setError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  }, [data, id, documentContents]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'image/*': ['.png', '.jpg', '.jpeg']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 5
  });

  const handleConfigurePrompt = (fileName: string) => {
    const docContent = documentContents.get(fileName);
    if (docContent && data.onConfigurePrompt) {
      data.onConfigurePrompt({
        name: fileName,
        content: docContent.content,
        type: docContent.type,
        originalFile: docContent.file
      });
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 w-[400px] relative group">
      <Handle type="source" position={Position.Right} />
      
      {/* Delete Button */}
      {data.onDelete && (
        <button
          onClick={data.onDelete}
          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-red-600 z-10"
        >
          <X className="h-3 w-3" />
        </button>
      )}
      
      <div className="p-4">
        <div className="text-lg font-semibold mb-2 text-gray-800 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Document Intake
          <div className="flex items-center gap-1 ml-auto">
            <Brain className="h-5 w-5 text-purple-500" />
            <span className="text-xs text-purple-600 font-normal">Server Processing</span>
          </div>
        </div>
        
        <div 
          {...getRootProps()} 
          className={cn(
            "border-2 border-dashed rounded-lg p-6 transition-colors cursor-pointer",
            "flex flex-col items-center justify-center gap-3",
            isDragActive 
              ? "border-blue-500 bg-blue-50" 
              : error
                ? "border-red-300 bg-red-50"
                : "border-gray-300 hover:border-gray-400"
          )}
        >
          <input {...getInputProps()} />
          
          {isProcessing ? (
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
          ) : error ? (
            <AlertCircle className="h-8 w-8 text-red-500" />
          ) : isDragActive ? (
            <Upload className="h-8 w-8 text-blue-500" />
          ) : (
            <FileText className="h-8 w-8 text-gray-400" />
          )}
          
          <div className="text-center">
            <p className={cn(
              "text-sm",
              error ? "text-red-600" : "text-gray-600"
            )}>
              {isProcessing 
                ? "Processing documents..."
                : error
                  ? error
                  : isDragActive
                    ? "Drop files here"
                    : "Drag & drop files here, or click to select"}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Supports PDF, Word, Excel, and Images (max 10MB)
            </p>
          </div>
        </div>

        {analyses.length > 0 && (
          <div className="mt-4 space-y-4">
            <div className="text-sm font-medium text-gray-700">Analysis Results:</div>
            {analyses.map((analysis, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-3 text-sm">
                <div className="font-medium text-gray-800 flex items-center justify-between">
                  <span>{analysis.fileName}</span>
                  <button
                    onClick={() => handleConfigurePrompt(analysis.fileName)}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-md transition-colors"
                  >
                    <Settings className="h-3 w-3" />
                    Configure Prompt
                  </button>
                </div>
                <div className="mt-2 space-y-2 text-xs text-gray-600">
                  <div className="flex flex-wrap gap-x-4">
                    <div>Words: {analysis.wordCount}</div>
                    {analysis.pageCount && <div>Pages: {analysis.pageCount}</div>}
                    {analysis.tables && <div>Tables: {analysis.tables}</div>}
                  </div>
                  
                  <div className="mt-3 space-y-2 bg-blue-50 p-2 rounded-md">
                    <div className="font-medium text-blue-700 flex items-center gap-1">
                      Backend Processing
                    </div>
                    {analysis.backend.status === 'processing' && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Processing on server (Docling)…
                        <span className="text-gray-400">
                          (<ElapsedTime startedAt={analysis.backend.startedAt} />)
                        </span>
                      </div>
                    )}
                    {analysis.backend.status === 'failed' && (
                      <div className="flex items-center gap-2 text-red-600">
                        <AlertCircle className="h-3 w-3" />
                        {analysis.backend.error}
                      </div>
                    )}
                    {analysis.backend.status === 'completed' && (
                      <>
                        <div className="flex items-center gap-2 text-green-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Processing complete
                          {analysis.backend.document.processing_confidence != null && (
                            <span className="text-gray-500">
                              ({(analysis.backend.document.processing_confidence * 100).toFixed(0)}% confidence)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 text-gray-600">
                          {analysis.backend.document.total_pages != null && (
                            <div className="flex items-center gap-1">
                              <FileStack className="h-3 w-3" /> {analysis.backend.document.total_pages} pages
                            </div>
                          )}
                          {analysis.backend.document.word_count != null && (
                            <div>{analysis.backend.document.word_count} words</div>
                          )}
                          {analysis.backend.document.has_tables && (
                            <div className="flex items-center gap-1">
                              <Table className="h-3 w-3" /> Tables
                            </div>
                          )}
                          {analysis.backend.document.has_images && (
                            <div className="flex items-center gap-1">
                              <ImageIcon className="h-3 w-3" /> Images
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-500">
                            {analysis.backend.document.total_elements} extracted elements
                          </span>
                          {analysis.backend.document.elements.length > 0 && (
                            <button
                              onClick={() => setViewingElementsFor(analysis.fileName)}
                              className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-md transition-colors"
                            >
                              <Eye className="h-3 w-3" />
                              View Extracted Data
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {viewingElementsFor && (() => {
        const viewingAnalysis = analyses.find((a) => a.fileName === viewingElementsFor);
        if (!viewingAnalysis || viewingAnalysis.backend.status !== 'completed') return null;
        return (
          <ExtractedDataModal
            fileName={viewingElementsFor}
            file={documentContents.get(viewingElementsFor)?.file}
            elements={viewingAnalysis.backend.document.elements}
            onClose={() => setViewingElementsFor(null)}
          />
        );
      })()}
    </div>
  );
}