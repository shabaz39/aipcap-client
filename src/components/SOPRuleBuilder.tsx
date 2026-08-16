import { useEffect, useState } from 'react';
import {
  Database, ArrowLeft, Plus, FileText, CheckCircle2, XCircle, AlertTriangle,
  Loader2, ClipboardList, Sparkles, X
} from 'lucide-react';
import { cn } from '../lib/utils';
import {
  listSOPs, createSOP, getSOP, deleteSOP, createSOPRule, deleteSOPRule,
  listDocuments, getBackendDocument, evaluateSOP, BackendApiError,
} from '../lib/api';
import type {
  SOPResponse, SOPWithRules, SOPRuleResponse, SOPRuleMatchResponse,
  DocumentResponse, ElementResponse,
} from '../types/api';

interface SOPRuleBuilderProps {
  onClose: () => void;
}

const STATUS_STYLE: Record<string, { icon: typeof CheckCircle2; className: string; label: string }> = {
  found: { icon: CheckCircle2, className: 'text-green-600 bg-green-50 border-green-200', label: 'Found' },
  warning: { icon: AlertTriangle, className: 'text-amber-600 bg-amber-50 border-amber-200', label: 'Warning' },
  missing: { icon: XCircle, className: 'text-red-600 bg-red-50 border-red-200', label: 'Missing' },
};

export function SOPRuleBuilder({ onClose }: SOPRuleBuilderProps) {
  const [sops, setSops] = useState<SOPResponse[]>([]);
  const [selectedSop, setSelectedSop] = useState<SOPWithRules | null>(null);
  const [loadingSops, setLoadingSops] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreateSop, setShowCreateSop] = useState(false);
  const [newSopName, setNewSopName] = useState('');
  const [newSopDescription, setNewSopDescription] = useState('');

  const refreshSops = async () => {
    setLoadingSops(true);
    try {
      setSops(await listSOPs());
    } catch (e) {
      setError(e instanceof BackendApiError ? e.message : String(e));
    } finally {
      setLoadingSops(false);
    }
  };

  useEffect(() => {
    refreshSops();
  }, []);

  const openSop = async (sopId: string) => {
    setError(null);
    try {
      setSelectedSop(await getSOP(sopId));
    } catch (e) {
      setError(e instanceof BackendApiError ? e.message : String(e));
    }
  };

  const handleCreateSop = async () => {
    if (!newSopName.trim()) return;
    try {
      const sop = await createSOP(newSopName.trim(), newSopDescription.trim() || undefined);
      setNewSopName('');
      setNewSopDescription('');
      setShowCreateSop(false);
      await refreshSops();
      await openSop(sop.id);
    } catch (e) {
      setError(e instanceof BackendApiError ? e.message : String(e));
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Database className="h-6 w-6 text-blue-600" />
            <div>
              <h1 className="text-xl font-semibold text-gray-800">SOP Rule Builder</h1>
              <p className="text-sm text-gray-600">
                Build rules from real fields in sample documents, then evaluate any document against them
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Back to Workflow
          </button>
        </div>
      </header>

      {error && (
        <div className="mx-6 mt-4 px-4 py-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="flex-1 overflow-auto p-6">
        {!selectedSop ? (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">SOPs</h2>
              <button
                onClick={() => setShowCreateSop((v) => !v)}
                className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" /> New SOP
              </button>
            </div>

            {showCreateSop && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3">
                <input
                  type="text"
                  value={newSopName}
                  onChange={(e) => setNewSopName(e.target.value)}
                  placeholder="SOP name, e.g. FSSAI Supplier Document Check"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <textarea
                  value={newSopDescription}
                  onChange={(e) => setNewSopDescription(e.target.value)}
                  placeholder="Description (optional)"
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleCreateSop}
                  disabled={!newSopName.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  Create
                </button>
              </div>
            )}

            {loadingSops ? (
              <div className="flex items-center gap-2 text-gray-500 py-8 justify-center">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading SOPs…
              </div>
            ) : sops.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <ClipboardList className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                No SOPs yet. Create one to start defining rules.
              </div>
            ) : (
              <div className="space-y-2">
                {sops.map((sop) => (
                  <div
                    key={sop.id}
                    className="w-full bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:border-blue-300 transition-colors flex items-start justify-between gap-2"
                  >
                    <button onClick={() => openSop(sop.id)} className="text-left flex-1">
                      <div className="font-medium text-gray-800">{sop.name}</div>
                      {sop.description && <div className="text-sm text-gray-500 mt-1">{sop.description}</div>}
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          await deleteSOP(sop.id);
                          await refreshSops();
                        } catch (e) {
                          setError(e instanceof BackendApiError ? e.message : String(e));
                        }
                      }}
                      className="text-gray-400 hover:text-red-500 shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <SOPDetail
            sop={selectedSop}
            onBack={() => setSelectedSop(null)}
            onRuleAdded={() => openSop(selectedSop.id)}
            onError={setError}
          />
        )}
      </div>
    </div>
  );
}

function SOPDetail({
  sop, onBack, onRuleAdded, onError,
}: {
  sop: SOPWithRules;
  onBack: () => void;
  onRuleAdded: () => void;
  onError: (msg: string) => void;
}) {
  const [showAddRule, setShowAddRule] = useState(false);

  const handleDeleteRule = async (ruleId: string) => {
    try {
      await deleteSOPRule(sop.id, ruleId);
      onRuleAdded();
    } catch (e) {
      onError(e instanceof BackendApiError ? e.message : String(e));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> Back to SOPs
      </button>

      <div>
        <h2 className="text-xl font-semibold text-gray-800">{sop.name}</h2>
        {sop.description && <p className="text-sm text-gray-500 mt-1">{sop.description}</p>}
      </div>

      {/* Rules */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium text-gray-800">Field Rules</h3>
          <button
            onClick={() => setShowAddRule((v) => !v)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Add Rule
          </button>
        </div>

        {sop.rules.length === 0 && !showAddRule && (
          <div className="text-sm text-gray-500 py-4 text-center">No rules yet.</div>
        )}

        <div className="space-y-2 mb-3">
          {sop.rules.map((rule) => (
            <div key={rule.id} className="border border-gray-200 rounded-lg p-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-800 text-sm">{rule.name}</span>
                    {rule.required && (
                      <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">required</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{rule.description}</p>
                  {rule.validation_hint && (
                    <p className="text-xs text-purple-600 mt-1">Validation: {rule.validation_hint}</p>
                  )}
                  {rule.example_content && (
                    <p className="text-xs text-gray-400 mt-1 italic truncate">Example: "{rule.example_content}"</p>
                  )}
                </div>
                <button onClick={() => handleDeleteRule(rule.id)} className="text-gray-400 hover:text-red-500">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {showAddRule && (
          <AddRuleForm
            sopId={sop.id}
            onDone={() => {
              setShowAddRule(false);
              onRuleAdded();
            }}
            onError={onError}
          />
        )}
      </div>

      {/* Evaluate */}
      <EvaluatePanel sopId={sop.id} onError={onError} />
    </div>
  );
}

function AddRuleForm({
  sopId, onDone, onError,
}: {
  sopId: string;
  onDone: () => void;
  onError: (msg: string) => void;
}) {
  const [mode, setMode] = useState<'sample' | 'manual'>('sample');
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [elements, setElements] = useState<ElementResponse[]>([]);
  const [loadingElements, setLoadingElements] = useState(false);
  const [exampleElement, setExampleElement] = useState<ElementResponse | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [validationHint, setValidationHint] = useState('');
  const [required, setRequired] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mode === 'sample') {
      listDocuments().then((res) => setDocuments(res.documents)).catch((e) => onError(e instanceof BackendApiError ? e.message : String(e)));
    }
  }, [mode, onError]);

  const handlePickDocument = async (docId: string) => {
    setSelectedDocId(docId);
    setExampleElement(null);
    setElements([]);
    if (!docId) return;
    setLoadingElements(true);
    try {
      const doc = await getBackendDocument(docId, true);
      setElements(doc.elements);
    } catch (e) {
      onError(e instanceof BackendApiError ? e.message : String(e));
    } finally {
      setLoadingElements(false);
    }
  };

  const handlePickElement = (el: ElementResponse) => {
    setExampleElement(el);
  };

  const handleSave = async () => {
    if (!name.trim() || !description.trim()) return;
    setSaving(true);
    try {
      await createSOPRule(sopId, {
        name: name.trim(),
        description: description.trim(),
        validation_hint: validationHint.trim() || undefined,
        required,
        example_document_id: mode === 'sample' ? selectedDocId || undefined : undefined,
        example_element_id: mode === 'sample' ? exampleElement?.id : undefined,
        example_content: mode === 'sample' ? exampleElement?.content ?? undefined : undefined,
      });
      onDone();
    } catch (e) {
      onError(e instanceof BackendApiError ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border-t border-gray-200 pt-4 space-y-4">
      <div className="flex gap-2">
        <button
          onClick={() => setMode('sample')}
          className={cn('px-3 py-1.5 text-sm rounded-lg', mode === 'sample' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600')}
        >
          From a sample document
        </button>
        <button
          onClick={() => setMode('manual')}
          className={cn('px-3 py-1.5 text-sm rounded-lg', mode === 'manual' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600')}
        >
          Write manually
        </button>
      </div>

      {mode === 'sample' && (
        <div className="space-y-3">
          <select
            value={selectedDocId}
            onChange={(e) => handlePickDocument(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option value="">Select a processed document…</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id} disabled={doc.processing_status !== 'completed'}>
                {doc.filename} {doc.processing_status !== 'completed' ? `(${doc.processing_status})` : ''}
              </option>
            ))}
          </select>

          {loadingElements && (
            <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading elements…</div>
          )}

          {elements.length > 0 && (
            <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
              {elements.map((el) => (
                <button
                  key={el.id}
                  onClick={() => handlePickElement(el)}
                  className={cn(
                    'w-full text-left px-3 py-2 text-sm hover:bg-gray-50',
                    exampleElement?.id === el.id && 'bg-blue-50'
                  )}
                >
                  <span className="text-xs px-1.5 py-0.5 bg-gray-100 rounded mr-2 capitalize">{el.element_type}</span>
                  {el.content || '(no text)'}
                </button>
              ))}
            </div>
          )}

          {exampleElement && (
            <div className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-2">
              Using as example: "{exampleElement.content}"
            </div>
          )}
        </div>
      )}

      {(mode === 'manual' || exampleElement) && (
        <div className="space-y-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rule name, e.g. FSSAI License Number"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              exampleElement
                ? `Describe what this field is, e.g. "The supplier's FSSAI license number, usually near a label like 'FSSAI License No'."`
                : 'Describe what this field is and where it typically appears'
            }
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            value={validationHint}
            onChange={(e) => setValidationHint(e.target.value)}
            placeholder="Validation hint (optional), e.g. 'must not be expired'"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
            Required
          </label>
          <button
            onClick={handleSave}
            disabled={saving || !name.trim() || !description.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {saving ? 'Saving…' : 'Save Rule'}
          </button>
        </div>
      )}
    </div>
  );
}

function EvaluatePanel({ sopId, onError }: { sopId: string; onError: (msg: string) => void }) {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [results, setResults] = useState<SOPRuleMatchResponse[] | null>(null);
  const [ruleNames, setRuleNames] = useState<Record<string, string>>({});
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    listDocuments().then((res) => setDocuments(res.documents)).catch((e) => onError(e instanceof BackendApiError ? e.message : String(e)));
  }, [onError]);

  const handleEvaluate = async () => {
    if (!selectedDocId) return;
    setEvaluating(true);
    setResults(null);
    try {
      const sop = await getSOP(sopId);
      setRuleNames(Object.fromEntries(sop.rules.map((r: SOPRuleResponse) => [r.id, r.name])));
      const matches = await evaluateSOP(sopId, selectedDocId);
      setResults(matches);
    } catch (e) {
      onError(e instanceof BackendApiError ? e.message : String(e));
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-purple-500" /> Evaluate Against a Document
      </h3>
      <div className="flex gap-2 mb-4">
        <select
          value={selectedDocId}
          onChange={(e) => setSelectedDocId(e.target.value)}
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
        >
          <option value="">Select a document…</option>
          {documents.map((doc) => (
            <option key={doc.id} value={doc.id} disabled={doc.processing_status !== 'completed'}>
              {doc.filename} {doc.processing_status !== 'completed' ? `(${doc.processing_status})` : ''}
            </option>
          ))}
        </select>
        <button
          onClick={handleEvaluate}
          disabled={!selectedDocId || evaluating}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 text-sm flex items-center gap-2"
        >
          {evaluating && <Loader2 className="h-4 w-4 animate-spin" />}
          Evaluate
        </button>
      </div>

      {results && (
        <div className="space-y-2">
          {results.length === 0 && (
            <div className="text-sm text-gray-500">This SOP has no rules to evaluate.</div>
          )}
          {results.map((match) => {
            const style = STATUS_STYLE[match.status] ?? STATUS_STYLE.missing;
            const Icon = style.icon;
            return (
              <div key={match.id} className={cn('border rounded-lg p-3', style.className)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <Icon className="h-4 w-4" />
                    {ruleNames[match.rule_id] || match.rule_id}
                  </div>
                  {match.confidence != null && (
                    <span className="text-xs opacity-75">{(match.confidence * 100).toFixed(0)}%</span>
                  )}
                </div>
                {match.extracted_value && (
                  <div className="text-xs mt-1 flex items-center gap-1">
                    <FileText className="h-3 w-3" /> {match.extracted_value}
                  </div>
                )}
                {match.reasoning && <div className="text-xs mt-1 opacity-80">{match.reasoning}</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
