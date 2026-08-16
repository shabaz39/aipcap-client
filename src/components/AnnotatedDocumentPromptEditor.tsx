import React, { useState, useRef } from 'react';
import { ArrowLeft, FileText, Sparkles, Square, MousePointer, Trash2, Save, Zap } from 'lucide-react';

// Enhanced annotation interface with text extraction
interface EnhancedAnnotation {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  instruction: string;
  type: 'extract' | 'validate' | 'compare' | 'analyze';
  color: string;
  extractedText: string;
  textPreview: string;
}

interface AnnotatedPromptEditorProps {
  document: {
    name: string;
    content: string;
    type: string;
    originalFile?: File;
  };
  onBack: () => void;
  onSavePrompt: (prompt: string, annotations: EnhancedAnnotation[]) => void;
}

const annotationTypes = [
  { id: 'extract', label: 'Extract Data', color: '#3B82F6', icon: '📋' },
  { id: 'validate', label: 'Validate Info', color: '#10B981', icon: '✅' },
  { id: 'compare', label: 'Compare Values', color: '#F59E0B', icon: '🔍' },
  { id: 'analyze', label: 'Analyze Section', color: '#8B5CF6', icon: '🧠' }
];

export default function AnnotatedPromptEditor({ document: documentProp, onBack, onSavePrompt }: AnnotatedPromptEditorProps) {
  const [annotations, setAnnotations] = useState<EnhancedAnnotation[]>([]);
  const [selectedTool, setSelectedTool] = useState<'select' | 'annotate'>('select');
  const [selectedAnnotationType, setSelectedAnnotationType] = useState<'extract' | 'validate' | 'compare' | 'analyze'>('extract');
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentAnnotation, setCurrentAnnotation] = useState<Partial<EnhancedAnnotation> | null>(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState<string | null>(null);
  const [showInstructionModal, setShowInstructionModal] = useState(false);
  const [editingInstruction, setEditingInstruction] = useState('');
  const [tempLabel, setTempLabel] = useState('');
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Function to render document content based on type
  const renderDocumentContent = () => {
    // Handle spreadsheet files
    if (documentProp.type.includes('spreadsheet') || documentProp.name.match(/\.(xlsx|xls)$/i)) {
      try {
        const data = JSON.parse(documentProp.content);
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
        return <pre className="whitespace-pre-wrap text-sm text-gray-700">{documentProp.content}</pre>;
      }
    }
    
    // Handle all text-based documents (including PDFs converted to text)
    return <pre className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed">{documentProp.content}</pre>;
  };

  // Enhanced text extraction function
  const extractTextFromArea = (
    x: number, 
    y: number, 
    width: number, 
    height: number,
    containerElement: HTMLElement
  ): string => {
    try {
      const elementsInArea: string[] = [];
      
      // Get all text nodes in the container using DOM document
      const walker = window.document.createTreeWalker(
        containerElement,
        NodeFilter.SHOW_TEXT,
        null
      );
      
      const containerRect = containerElement.getBoundingClientRect();
      let node;
      
      while ((node = walker.nextNode())) {
        if (node.parentElement && node.textContent && node.textContent.trim()) {
          const rect = node.parentElement.getBoundingClientRect();
          
          // Convert to relative coordinates
          const relativeX = rect.left - containerRect.left;
          const relativeY = rect.top - containerRect.top;
          
          // Check if element intersects with annotation area (with some tolerance)
          const tolerance = 5;
          if (
            relativeX < x + width + tolerance &&
            relativeX + rect.width > x - tolerance &&
            relativeY < y + height + tolerance &&
            relativeY + rect.height > y - tolerance
          ) {
            const text = node.textContent.trim();
            if (text && !elementsInArea.includes(text)) {
              elementsInArea.push(text);
            }
          }
        }
      }
      
      // Join all text with spaces and clean up
      const extractedText = elementsInArea.join(" ").trim();
      
      // If no text found through DOM traversal, try selection-based approach
      if (!extractedText && containerElement) {
        return extractTextUsingCoordinates(x, y, width, height, containerElement);
      }
      
      return extractedText;
    } catch (error) {
      console.warn("Primary text extraction failed:", error);
      
      // Fallback: try to extract from the raw document content
      return extractTextFallback(x, y, width, height);
    }
  };

  // Fallback text extraction using coordinates mapping
  const extractTextUsingCoordinates = (
    x: number, 
    y: number, 
    width: number, 
    height: number,
    containerElement: HTMLElement
  ): string => {
    try {
      // Find elements within the coordinates using DOM document
      const elementsAtPoint = window.document.elementsFromPoint(
        x + containerElement.getBoundingClientRect().left + width/2,
        y + containerElement.getBoundingClientRect().top + height/2
      );
      
      let extractedText = "";
      elementsAtPoint.forEach((element: Element) => {
        if (element.textContent && containerElement.contains(element)) {
          const text = element.textContent.trim();
          if (text && !extractedText.includes(text)) {
            extractedText += text + " ";
          }
        }
      });
      
      return extractedText.trim();
    } catch (error) {
      console.warn("Coordinate-based extraction failed:", error);
      return "";
    }
  };

  // Final fallback using document content estimation
  const extractTextFallback = (x: number, y: number, width: number, height: number): string => {
    // This is a very basic fallback - estimate text position based on line height
    // In a real implementation, you might want to use more sophisticated text mapping
    const lines = documentProp.content.split('\n');
    const estimatedLineHeight = 20; // pixels
    const startLine = Math.floor(y / estimatedLineHeight);
    const endLine = Math.floor((y + height) / estimatedLineHeight);
    
    if (startLine >= 0 && startLine < lines.length) {
      const selectedLines = lines.slice(startLine, Math.min(endLine + 1, lines.length));
      return selectedLines.join(' ').trim();
    }
    
    return "";
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (selectedTool !== 'annotate') return;
    
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setIsDrawing(true);
    setDrawStart({ x, y });
    setCurrentAnnotation({
      x,
      y,
      width: 0,
      height: 0,
      type: selectedAnnotationType
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || !drawStart || !currentAnnotation) return;
    
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    
    const width = Math.abs(currentX - drawStart.x);
    const height = Math.abs(currentY - drawStart.y);
    const x = Math.min(currentX, drawStart.x);
    const y = Math.min(currentY, drawStart.y);
    
    setCurrentAnnotation({
      ...currentAnnotation,
      x,
      y,
      width,
      height
    });
  };

  // Enhanced handleMouseUp with text extraction
  const handleMouseUp = () => {
    if (!isDrawing || !currentAnnotation || !currentAnnotation.width || !currentAnnotation.height) {
      setIsDrawing(false);
      setCurrentAnnotation(null);
      return;
    }
    
    // Extract text from the annotated area
    const extractedText = containerRef.current 
      ? extractTextFromArea(
          currentAnnotation.x!,
          currentAnnotation.y!,
          currentAnnotation.width!,
          currentAnnotation.height!,
          containerRef.current
        )
      : "";
    
    const annotationType = annotationTypes.find(t => t.id === selectedAnnotationType);
    const newAnnotation: EnhancedAnnotation = {
      id: crypto.randomUUID(),
      x: currentAnnotation.x!,
      y: currentAnnotation.y!,
      width: currentAnnotation.width!,
      height: currentAnnotation.height!,
      label: `${annotationType?.label} ${annotations.length + 1}`,
      instruction: '',
      type: selectedAnnotationType,
      color: annotationType?.color || '#3B82F6',
      extractedText: extractedText,
      textPreview: extractedText.substring(0, 50) + (extractedText.length > 50 ? "..." : "")
    };
    
    setAnnotations([...annotations, newAnnotation]);
    setSelectedAnnotation(newAnnotation.id);
    setTempLabel(newAnnotation.label);
    setEditingInstruction('');
    setShowInstructionModal(true);
    setIsDrawing(false);
    setCurrentAnnotation(null);
  };

  const handleAnnotationClick = (annotation: EnhancedAnnotation) => {
    if (selectedTool === 'select') {
      setSelectedAnnotation(annotation.id);
      setTempLabel(annotation.label);
      setEditingInstruction(annotation.instruction);
      setShowInstructionModal(true);
    }
  };

  const updateAnnotation = (id: string, updates: Partial<EnhancedAnnotation>) => {
    setAnnotations(annotations.map(ann => 
      ann.id === id ? { ...ann, ...updates } : ann
    ));
  };

  const deleteAnnotation = (id: string) => {
    setAnnotations(annotations.filter(ann => ann.id !== id));
    setSelectedAnnotation(null);
  };

  const saveInstruction = () => {
    if (selectedAnnotation) {
      updateAnnotation(selectedAnnotation, {
        label: tempLabel,
        instruction: editingInstruction
      });
    }
    setShowInstructionModal(false);
    setSelectedAnnotation(null);
  };

  // Enhanced prompt generation with actual extracted text
  const generatePromptFromAnnotations = () => {
    let prompt = `Analyze this ${documentProp.type} document and perform the following tasks:\n\n`;
    
    annotations.forEach((annotation, index) => {
      const hasText = annotation.extractedText && annotation.extractedText.length > 0;
      
      if (hasText) {
        // Include the actual extracted text in the prompt
        const typeInstruction: Record<EnhancedAnnotation['type'], string> = {
          extract: `From this text: "${annotation.extractedText}"\nExtract: ${annotation.instruction || "the relevant information"}`,
          validate: `Validate this text: "${annotation.extractedText}"\nAgainst criteria: ${annotation.instruction || "standard requirements"}`,
          compare: `Compare this text: "${annotation.extractedText}"\nWith: ${annotation.instruction || "expected values"}`,
          analyze: `Analyze this text: "${annotation.extractedText}"\nFor: ${annotation.instruction || "key insights"}`
        };
        
        prompt += `${index + 1}. ${typeInstruction[annotation.type]}\n\n`;
      } else {
        // Fallback if text extraction failed
        prompt += `${index + 1}. ${annotation.label}: ${annotation.instruction || "Process the selected area"}\n\n`;
      }
    });
    
    prompt += `Provide results in a structured format with clear sections for each task.`;
    
    setGeneratedPrompt(prompt);
  };

  const handleSave = () => {
    if (annotations.length > 0) {
      generatePromptFromAnnotations();
      // Use the generated prompt that includes extracted text
      onSavePrompt(generatedPrompt, annotations);
    }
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
              <h1 className="text-xl font-semibold text-gray-800">Visual Document Annotation</h1>
              <p className="text-sm text-gray-600 mt-1">{documentProp.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={generatePromptFromAnnotations}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Zap className="h-4 w-4" />
              Generate Prompt
            </button>
            <button
              onClick={handleSave}
              disabled={annotations.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300"
            >
              <Save className="h-4 w-4" />
              Save Configuration
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Toolbar */}
        <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 gap-3">
          <button
            onClick={() => setSelectedTool('select')}
            className={`p-3 rounded-lg transition-colors ${
              selectedTool === 'select' 
                ? 'bg-blue-100 text-blue-600' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
            title="Select Tool"
          >
            <MousePointer className="h-5 w-5" />
          </button>
          
          <button
            onClick={() => setSelectedTool('annotate')}
            className={`p-3 rounded-lg transition-colors ${
              selectedTool === 'annotate' 
                ? 'bg-blue-100 text-blue-600' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
            title="Annotation Tool"
          >
            <Square className="h-5 w-5" />
          </button>
          
          <div className="w-full h-px bg-gray-200 my-2" />
          
          {annotationTypes.map((type) => (
            <button
              key={type.id}
              onClick={() => setSelectedAnnotationType(type.id as EnhancedAnnotation['type'])}
              className={`p-2 rounded-lg text-xs transition-colors ${
                selectedAnnotationType === type.id 
                  ? 'bg-blue-100 text-blue-600 border-2 border-blue-300' 
                  : 'text-gray-600 hover:bg-gray-100 border-2 border-transparent'
              }`}
              style={{ backgroundColor: selectedAnnotationType === type.id ? `${type.color}20` : undefined }}
              title={type.label}
            >
              {type.icon}
            </button>
          ))}
        </div>

        {/* Document Viewer */}
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-4xl mx-auto">
            <div 
              ref={containerRef}
              className="relative bg-white rounded-lg shadow-sm border border-gray-200 p-6"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              style={{ cursor: selectedTool === 'annotate' ? 'crosshair' : 'default' }}
            >
              {/* Document Content */}
              <div className="relative select-none">
                <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-200">
                  <FileText className="h-5 w-5 text-gray-500" />
                  <h2 className="font-medium text-gray-700">Document Content</h2>
                  <span className="text-sm text-gray-500 ml-auto">
                    {annotations.length} annotation{annotations.length !== 1 ? 's' : ''}
                  </span>
                </div>
                
                {/* ACTUAL DOCUMENT CONTENT */}
                {renderDocumentContent()}
              </div>

              {/* Annotations Overlay */}
              <div ref={overlayRef} className="absolute inset-0 pointer-events-none">
                {/* Existing Annotations */}
                {annotations.map((annotation) => (
                  <div
                    key={annotation.id}
                    className="absolute border-2 pointer-events-auto cursor-pointer"
                    style={{
                      left: annotation.x,
                      top: annotation.y,
                      width: annotation.width,
                      height: annotation.height,
                      borderColor: annotation.color,
                      backgroundColor: `${annotation.color}20`
                    }}
                    onClick={() => handleAnnotationClick(annotation)}
                  >
                    <div 
                      className="absolute -top-6 left-0 px-2 py-1 text-xs font-medium text-white rounded"
                      style={{ backgroundColor: annotation.color }}
                    >
                      {annotation.label}
                    </div>
                  </div>
                ))}
                
                {/* Current Drawing Annotation */}
                {currentAnnotation && isDrawing && (
                  <div
                    className="absolute border-2 border-dashed"
                    style={{
                      left: currentAnnotation.x,
                      top: currentAnnotation.y,
                      width: currentAnnotation.width,
                      height: currentAnnotation.height,
                      borderColor: annotationTypes.find(t => t.id === selectedAnnotationType)?.color,
                      backgroundColor: `${annotationTypes.find(t => t.id === selectedAnnotationType)?.color}20`
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Annotation Panel */}
        <div className="w-80 bg-white border-l border-gray-200 p-6 overflow-auto">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="h-5 w-5 text-purple-500" />
            <h2 className="text-lg font-semibold text-gray-800">Annotations</h2>
          </div>

          {annotations.length === 0 ? (
            <div className="bg-gray-50 rounded-lg p-8 text-center">
              <Square className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-gray-600 font-medium mb-2">No annotations yet</p>
              <p className="text-sm text-gray-500">
                Select the annotation tool and draw boxes on the document to create AI instructions
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {annotations.map((annotation) => (
                <div key={annotation.id} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: annotation.color }}
                      />
                      <span className="text-sm font-medium text-gray-800">{annotation.label}</span>
                    </div>
                    <button
                      onClick={() => deleteAnnotation(annotation.id)}
                      className="p-1 hover:bg-gray-100 rounded transition-colors"
                    >
                      <Trash2 className="h-3 w-3 text-gray-400" />
                    </button>
                  </div>
                  
                  <div className="text-xs text-gray-600 mb-2">
                    Type: {annotationTypes.find(t => t.id === annotation.type)?.label}
                  </div>
                  
                  {/* Show extracted text preview */}
                  {annotation.extractedText && (
                    <div className="text-xs text-blue-700 bg-blue-50 rounded p-2 mb-2">
                      <div className="font-medium">Extracted text:</div>
                      <div className="italic">"{annotation.textPreview}"</div>
                      {annotation.extractedText.length > 50 && (
                        <div className="text-xs text-blue-600 mt-1">
                          Full text: {annotation.extractedText.length} characters
                        </div>
                      )}
                    </div>
                  )}
                  
                  {annotation.instruction && (
                    <div className="text-xs text-gray-700 bg-gray-50 rounded p-2 mb-2">
                      <div className="font-medium">Instruction:</div>
                      <div>{annotation.instruction}</div>
                    </div>
                  )}
                  
                  <button
                    onClick={() => handleAnnotationClick(annotation)}
                    className="mt-2 text-xs text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    Edit instruction
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Generated Prompt Preview */}
          {generatedPrompt && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="font-medium text-gray-800 mb-3">Generated Prompt</h3>
              <div className="bg-purple-50 rounded-lg p-3">
                <pre className="text-xs text-purple-800 whitespace-pre-wrap">
                  {generatedPrompt}
                </pre>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="font-medium text-gray-700 mb-3">How to use:</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">1.</span>
                <span>Select annotation tool from toolbar</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">2.</span>
                <span>Choose annotation type (extract, validate, etc.)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">3.</span>
                <span>Draw boxes around relevant sections</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">4.</span>
                <span>Add specific instructions for each annotation</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">5.</span>
                <span>Generate and save the AI prompt</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Instruction Modal */}
      {showInstructionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-[480px] max-h-[80vh] overflow-auto">
            <h3 className="text-lg font-semibold mb-4">Configure Annotation</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Label
                </label>
                <input
                  type="text"
                  value={tempLabel}
                  onChange={(e) => setTempLabel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="e.g., Test Results Table"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  AI Instruction
                </label>
                <textarea
                  value={editingInstruction}
                  onChange={(e) => setEditingInstruction(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  rows={4}
                  placeholder="e.g., Extract all test results and their pass/fail status. Include test standards and sample information."
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowInstructionModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md border border-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={saveInstruction}
                className="px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-md"
              >
                Save Instruction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}