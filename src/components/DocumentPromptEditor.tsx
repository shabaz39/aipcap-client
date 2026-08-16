import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, FileText, Sparkles, Check, X, Edit2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface DocumentPromptEditorProps {
  document: {
    name: string;
    content: string;
    type: string;
    originalFile?: File;
  };
  onBack: () => void;
  onSavePrompt: (prompt: string) => void;
}

interface Selection {
  text: string;
  start: number;
  end: number;
}

interface PromptAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  template: (text: string) => string;
}

const promptActions: PromptAction[] = [
  {
    id: 'extract',
    label: 'Extract',
    icon: '📋',
    template: (text) => `Extract and return only the following information from the document: "${text}"`
  },
  {
    id: 'compare',
    label: 'Compare',
    icon: '🔍',
    template: (text) => `Compare "${text}" with the expected value and return whether they match`
  },
  {
    id: 'understand',
    label: 'Understand',
    icon: '🧠',
    template: (text) => `Analyze and explain the meaning and context of: "${text}"`
  },
  {
    id: 'summarize',
    label: 'Summarize',
    icon: '📝',
    template: (text) => `Provide a brief summary of the following section: "${text}"`
  }
];

export function DocumentPromptEditor({ document, onBack, onSavePrompt }: DocumentPromptEditorProps) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [showActions, setShowActions] = useState(false);
  const [actionPosition, setActionPosition] = useState({ x: 0, y: 0 });
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState('');
  const documentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      // Don't process if clicking on action menu
      const target = e.target as HTMLElement;
      if (target.closest('.action-menu')) {
        return;
      }
      
      const selectedText = window.getSelection()?.toString().trim();
      if (selectedText && documentRef.current) {
        const range = window.getSelection()?.getRangeAt(0);
        if (range) {
          const rect = range.getBoundingClientRect();
          const containerRect = documentRef.current.getBoundingClientRect();
          
          setSelection({
            text: selectedText,
            start: range.startOffset,
            end: range.endOffset
          });
          
          setActionPosition({
            x: rect.left - containerRect.left + rect.width / 2,
            y: rect.top - containerRect.top - 40
          });
          setShowActions(true);
        }
      } else if (!target.closest('.action-menu')) {
        setShowActions(false);
      }
    };

    window.document.addEventListener('mouseup', handleMouseUp);
    return () => window.document.removeEventListener('mouseup', handleMouseUp);
  }, []);

  const handleActionSelect = (action: PromptAction) => {
    if (selection) {
      const prompt = action.template(selection.text);
      setGeneratedPrompt(prompt);
      setEditedPrompt(prompt);
      setShowActions(false);
      // Clear the text selection
      window.getSelection()?.removeAllRanges();
    }
  };

  const handleSavePrompt = () => {
    onSavePrompt(isEditingPrompt ? editedPrompt : generatedPrompt);
  };

  const renderDocumentContent = () => {
    // Handle spreadsheet files
    if (document.type.includes('spreadsheet') || document.name.match(/\.(xlsx|xls)$/i)) {
      try {
        const data = JSON.parse(document.content);
        return (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr>
                  {Object.keys(data[0] || {}).map((key) => (
                    <th key={key} className="border border-gray-300 px-4 py-2 bg-gray-100 text-left text-sm font-medium text-gray-700">
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 20).map((row: Record<string, unknown>, idx: number) => (
                  <tr key={idx}>
                    {Object.values(row).map((value: unknown, cellIdx: number) => (
                      <td key={cellIdx} className="border border-gray-300 px-4 py-2 text-sm text-gray-600">
                        {String(value)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length > 20 && (
              <div className="text-center py-4 text-sm text-gray-500">
                Showing first 20 rows of {data.length} total
              </div>
            )}
          </div>
        );
      } catch {
        return <pre className="whitespace-pre-wrap text-sm text-gray-700">{document.content}</pre>;
      }
    }
    
    // Handle all text-based documents (including PDFs converted to text)
    return <pre className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed">{document.content}</pre>;
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-5 w-5 text-gray-600" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Configure Document Prompt</h1>
              <p className="text-sm text-gray-600 mt-1">{document.name}</p>
            </div>
          </div>
          <button
            onClick={handleSavePrompt}
            disabled={!generatedPrompt}
            className={cn(
              "px-4 py-2 rounded-lg font-medium transition-colors",
              generatedPrompt
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            )}
          >
            Save Configuration
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Document Viewer */}
        <div className="flex-1 overflow-auto p-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 relative">
            <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-200">
              <FileText className="h-5 w-5 text-gray-500" />
              <h2 className="font-medium text-gray-700">Document Content</h2>
              <span className="text-sm text-gray-500 ml-auto">Select text to build prompt</span>
            </div>
            
            <div 
              ref={documentRef}
              className="relative select-text"
              style={{ opacity: generatedPrompt ? 0.7 : 1 }}
            >
              {renderDocumentContent()}
              
              {/* Action Menu */}
              {showActions && (
                <div 
                  className="action-menu absolute z-10 bg-white rounded-lg shadow-lg border border-gray-200 p-2"
                  style={{ 
                    left: `${actionPosition.x}px`, 
                    top: `${actionPosition.y}px`,
                    transform: 'translateX(-50%)'
                  }}
                >
                  <div className="flex items-center gap-1">
                    {promptActions.map((action) => (
                      <button
                        key={action.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleActionSelect(action);
                        }}
                        className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 rounded-md transition-colors"
                      >
                        <span className="text-lg">{action.icon}</span>
                        <span className="text-sm font-medium text-gray-700">{action.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-t-8 border-t-white"></div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Prompt Editor */}
        <div className="w-96 bg-white border-l border-gray-200 p-6 overflow-auto">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="h-5 w-5 text-purple-500" />
            <h2 className="text-lg font-semibold text-gray-800">AI Prompt</h2>
          </div>

          {!generatedPrompt ? (
            <div className="bg-gray-50 rounded-lg p-8 text-center">
              <div className="text-gray-400 mb-2">
                <FileText className="h-12 w-12 mx-auto mb-3" />
              </div>
              <p className="text-gray-600 font-medium mb-2">No prompt generated yet</p>
              <p className="text-sm text-gray-500">
                Select text from the document to start building your prompt
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-medium text-purple-900">Generated Prompt</h3>
                  <button
                    onClick={() => setIsEditingPrompt(!isEditingPrompt)}
                    className="p-1 hover:bg-purple-100 rounded transition-colors"
                  >
                    <Edit2 className="h-4 w-4 text-purple-700" />
                  </button>
                </div>
                
                {isEditingPrompt ? (
                  <div className="space-y-3">
                    <textarea
                      value={editedPrompt}
                      onChange={(e) => setEditedPrompt(e.target.value)}
                      className="w-full h-32 p-3 border border-purple-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="Edit your prompt..."
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setIsEditingPrompt(false);
                          setEditedPrompt(generatedPrompt);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                      >
                        <X className="h-3 w-3" />
                        Cancel
                      </button>
                      <button
                        onClick={() => setIsEditingPrompt(false)}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm bg-purple-600 text-white hover:bg-purple-700 rounded-md transition-colors"
                      >
                        <Check className="h-3 w-3" />
                        Apply
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-purple-800 leading-relaxed">
                    {editedPrompt || generatedPrompt}
                  </p>
                )}
              </div>

              {selection && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-700 mb-2">Selected Text</h4>
                  <p className="text-sm text-gray-600 italic">"{selection.text}"</p>
                </div>
              )}

              <div className="pt-4 border-t border-gray-200">
                <h4 className="font-medium text-gray-700 mb-3">Prompt Tips</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>Be specific about what information you want to extract</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>Include context about expected format or structure</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>Specify any validation rules or conditions</span>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}