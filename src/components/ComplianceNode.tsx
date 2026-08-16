import { useEffect, useState } from 'react';
import { Handle, Position } from 'reactflow';
import {
  ClipboardCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Activity,
  FileSearch,
  RefreshCw,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { listSOPs, getSOP, evaluateSOP, BackendApiError } from '../lib/api';
import type { SOPResponse, SOPWithRules, SOPRuleMatchResponse, SOPRuleMatchStatus } from '../types/api';

interface ComplianceNodeProps {
  data: {
    label: string;
    documentIds?: string[];
    onDelete?: () => void;
  };
  isConnectable?: boolean;
}

const STATUS_STYLE: Record<SOPRuleMatchStatus, { icon: typeof CheckCircle2; card: string; badge: string }> = {
  found: { icon: CheckCircle2, card: 'border-green-200 bg-green-50', badge: 'text-green-600' },
  warning: { icon: AlertTriangle, card: 'border-yellow-200 bg-yellow-50', badge: 'text-yellow-600' },
  missing: { icon: XCircle, card: 'border-red-200 bg-red-50', badge: 'text-red-600' },
};

export function ComplianceNode({ data, isConnectable }: ComplianceNodeProps) {
  const [sops, setSops] = useState<SOPResponse[]>([]);
  const [selectedSopId, setSelectedSopId] = useState<string>('');
  const [sopDetail, setSopDetail] = useState<SOPWithRules | null>(null);
  const [matches, setMatches] = useState<SOPRuleMatchResponse[] | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const documentId = data.documentIds?.[data.documentIds.length - 1];

  useEffect(() => {
    listSOPs()
      .then((result) => {
        setSops(result);
        if (result.length > 0) setSelectedSopId((prev) => prev || result[0].id);
      })
      .catch((e) => setError(e instanceof BackendApiError ? e.message : String(e)));
  }, []);

  useEffect(() => {
    if (!selectedSopId) return;
    getSOP(selectedSopId)
      .then(setSopDetail)
      .catch((e) => setError(e instanceof BackendApiError ? e.message : String(e)));
  }, [selectedSopId]);

  const runEvaluation = async () => {
    if (!selectedSopId || !documentId) return;
    setIsEvaluating(true);
    setError(null);
    try {
      const result = await evaluateSOP(selectedSopId, documentId);
      setMatches(result);
    } catch (e) {
      setError(e instanceof BackendApiError ? e.message : String(e));
    } finally {
      setIsEvaluating(false);
    }
  };

  useEffect(() => {
    if (selectedSopId && documentId) {
      runEvaluation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSopId, documentId]);

  const ruleNames = new Map((sopDetail?.rules || []).map((r) => [r.id, r]));
  const foundCount = matches?.filter((m) => m.status === 'found').length ?? 0;
  const warningCount = matches?.filter((m) => m.status === 'warning').length ?? 0;
  const missingCount = matches?.filter((m) => m.status === 'missing').length ?? 0;
  const passRate = matches && matches.length > 0 ? Math.round((foundCount / matches.length) * 100) : null;

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 w-[450px] relative group">
      <Handle type="target" position={Position.Left} isConnectable={isConnectable} />
      <Handle type="source" position={Position.Right} isConnectable={isConnectable} />

      {data.onDelete && (
        <button
          onClick={data.onDelete}
          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-red-600 z-10"
        >
          <X className="h-3 w-3" />
        </button>
      )}

      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-green-600" />
            <div className="text-lg font-semibold text-gray-800">AI Compliance Check</div>
          </div>
          {matches && (
            <button
              onClick={runEvaluation}
              disabled={isEvaluating}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-50"
            >
              <RefreshCw className={cn('h-3 w-3', isEvaluating && 'animate-spin')} />
              Re-run
            </button>
          )}
        </div>

        {/* SOP selector */}
        <div className="mb-4">
          <select
            value={selectedSopId}
            onChange={(e) => { setSelectedSopId(e.target.value); setMatches(null); }}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            {sops.length === 0 && <option value="">No SOPs yet — create one in Rule Builder</option>}
            {sops.map((sop) => (
              <option key={sop.id} value={sop.id}>{sop.name}</option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-3 px-3 py-2 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
            {error}
          </div>
        )}

        {/* Metrics */}
        {matches && matches.length > 0 && (
          <div className="grid grid-cols-4 gap-2 mb-4">
            <div className="bg-blue-50 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-blue-800">{passRate}%</div>
              <div className="text-xs text-blue-600">Pass Rate</div>
            </div>
            <div className="bg-green-50 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-green-800">{foundCount}</div>
              <div className="text-xs text-green-600">Found</div>
            </div>
            <div className="bg-yellow-50 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-yellow-800">{warningCount}</div>
              <div className="text-xs text-yellow-600">Warning</div>
            </div>
            <div className="bg-red-50 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-red-800">{missingCount}</div>
              <div className="text-xs text-red-600">Missing</div>
            </div>
          </div>
        )}

        {/* Results */}
        {!documentId ? (
          <div className="text-center py-8 text-gray-500">
            <FileSearch className="h-12 w-12 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">Waiting for document input</p>
            <p className="text-xs mt-1">Connect a Document Intake node and upload a file</p>
          </div>
        ) : isEvaluating ? (
          <div className="flex items-center justify-center h-40">
            <div className="text-center">
              <Activity className="h-8 w-8 text-green-500 animate-spin mx-auto mb-2" />
              <p className="text-sm text-gray-600">Evaluating against {sopDetail?.name}…</p>
              <p className="text-xs text-gray-500 mt-1">Matching rules to extracted document fields</p>
            </div>
          </div>
        ) : matches && matches.length > 0 ? (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {matches.map((match) => {
              const rule = ruleNames.get(match.rule_id);
              const style = STATUS_STYLE[match.status] ?? STATUS_STYLE.missing;
              const Icon = style.icon;
              return (
                <div key={match.id} className={cn('rounded-lg p-3 text-sm border', style.card)}>
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Icon className={cn('h-4 w-4', style.badge)} />
                      <span className="font-medium text-gray-800">{rule?.name || match.rule_id}</span>
                    </div>
                    {match.confidence != null && (
                      <span className="text-xs text-gray-500">{(match.confidence * 100).toFixed(0)}%</span>
                    )}
                  </div>
                  {match.extracted_value && (
                    <p className="text-xs text-gray-700 mb-1">{match.extracted_value}</p>
                  )}
                  {match.reasoning && (
                    <p className="text-xs text-gray-500 italic">{match.reasoning}</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : matches ? (
          <div className="text-center py-8 text-gray-500 text-sm">This SOP has no rules yet.</div>
        ) : null}
      </div>
    </div>
  );
}
