import React, { useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { 
  CheckCircle2, 
  Users, 
  Clock, 
  FileCheck,
  UserCheck,
  AlertCircle,
  Brain,
  Shield,
  Workflow,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { DemoModeBadge } from './DemoModeBadge';

interface Approver {
  id: string;
  name: string;
  role: string;
  department: string;
  status: 'pending' | 'approved' | 'rejected' | 'reviewing';
  comments?: string;
  timestamp?: string;
  requiredFor: string[];
  aiRecommendation?: 'approve' | 'reject' | 'review';
  aiConfidence?: number;
}

interface ApprovalWorkflow {
  id: string;
  name: string;
  type: 'sequential' | 'parallel' | 'conditional';
  escalationTime: number; // hours
  autoApproveConditions?: string[];
}

interface ApprovalNodeProps {
  data: {
    label: string;
    workflowType?: string;
    complianceLevel?: string;
    onDelete?: () => void;
  };
  isConnectable?: boolean;
}

// The backend has no approval-workflow endpoint — there's nothing to wire this
// up to yet. Approvers, statuses, and AI analysis below are all simulated.
export function ApprovalNode({ data, isConnectable }: ApprovalNodeProps) {
  const [approvers, setApprovers] = useState<Approver[]>([]);
  const [workflow, setWorkflow] = useState<ApprovalWorkflow | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [overallStatus, setOverallStatus] = useState<'pending' | 'approved' | 'rejected' | 'partial'>('pending');
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);

  useEffect(() => {
    initializeApprovalWorkflow();
  }, [data.workflowType]);

  const initializeApprovalWorkflow = () => {
    setIsProcessing(true);
    
    // Simulate loading workflow configuration
    setTimeout(() => {
      const workflowConfig: ApprovalWorkflow = {
        id: '1',
        name: 'FDA 510(k) Approval Chain',
        type: 'sequential',
        escalationTime: 48,
        autoApproveConditions: [
          'All compliance checks passed',
          'Risk score < 20',
          'No critical findings'
        ]
      };
      
      const approversList: Approver[] = [
        {
          id: '1',
          name: 'Dr. Sarah Chen',
          role: 'Regulatory Affairs Manager',
          department: 'Regulatory',
          status: 'approved',
          comments: 'Document structure meets FDA requirements. Proceed to technical review.',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          requiredFor: ['FDA Submission', 'Clinical Compliance'],
          aiRecommendation: 'approve',
          aiConfidence: 96.5
        },
        {
          id: '2',
          name: 'Michael Rodriguez',
          role: 'Quality Director',
          department: 'Quality Assurance',
          status: 'reviewing',
          comments: 'Reviewing quality system documentation...',
          timestamp: new Date().toISOString(),
          requiredFor: ['QMS Compliance', 'ISO 13485'],
          aiRecommendation: 'approve',
          aiConfidence: 89.3
        },
        {
          id: '3',
          name: 'Dr. Jennifer Park',
          role: 'Clinical Director',
          department: 'Clinical Affairs',
          status: 'pending',
          requiredFor: ['Clinical Data', 'Safety Assessment'],
          aiRecommendation: 'review',
          aiConfidence: 78.2
        },
        {
          id: '4',
          name: 'Robert Thompson',
          role: 'VP Regulatory',
          department: 'Executive',
          status: 'pending',
          requiredFor: ['Final Sign-off', 'FDA Submission'],
          aiRecommendation: 'approve',
          aiConfidence: 92.1
        }
      ];
      
      setWorkflow(workflowConfig);
      setApprovers(approversList);
      
      // AI Analysis
      setAiAnalysis({
        recommendation: 'Proceed with Caution',
        confidence: 87.5,
        insights: [
          'Document completeness: 98%',
          'Regulatory alignment: Strong',
          'Potential delay risk in Clinical review',
          'Consider pre-submission meeting with FDA'
        ],
        estimatedApprovalTime: '3-5 business days',
        bottlenecks: ['Clinical data review may require additional clarification']
      });
      
      setIsProcessing(false);
    }, 1000);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'text-green-600 bg-green-50';
      case 'rejected':
        return 'text-red-600 bg-red-50';
      case 'reviewing':
        return 'text-blue-600 bg-blue-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'rejected':
        return <X className="h-4 w-4 text-red-500" />;
      case 'reviewing':
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getAIRecommendationColor = (recommendation?: string) => {
    switch (recommendation) {
      case 'approve':
        return 'text-green-600';
      case 'reject':
        return 'text-red-600';
      case 'review':
        return 'text-yellow-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 w-[420px] relative group">
      <Handle 
        type="target" 
        position={Position.Left} 
        isConnectable={isConnectable}
      />
      <Handle 
        type="source" 
        position={Position.Right} 
        isConnectable={isConnectable}
      />
      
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
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-blue-600" />
            <div className="text-lg font-semibold text-gray-800">
              Smart Approval Chain
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DemoModeBadge reason="No approval-workflow endpoint exists on the backend yet — this is simulated." />
            <Brain className="h-4 w-4 text-purple-500" />
            <span className="text-xs text-purple-600 font-medium">
              AI-Assisted
            </span>
          </div>
        </div>

        {/* Workflow Info */}
        {workflow && (
          <div className="bg-blue-50 rounded-lg p-3 mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Workflow className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-800">{workflow.name}</span>
              </div>
              <span className="text-xs text-blue-600">
                {workflow.type === 'sequential' ? 'Sequential' : 'Parallel'}
              </span>
            </div>
            {workflow.autoApproveConditions && (
              <div className="text-xs text-blue-700">
                <span className="font-medium">Auto-approve if:</span>
                <ul className="mt-1 ml-4 list-disc">
                  {workflow.autoApproveConditions.map((condition, idx) => (
                    <li key={idx}>{condition}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Approvers List */}
        {isProcessing ? (
          <div className="flex items-center justify-center h-40">
            <div className="text-center">
              <Users className="h-8 w-8 text-blue-500 animate-pulse mx-auto mb-2" />
              <p className="text-sm text-gray-600">Loading approval workflow...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {approvers.map((approver, index) => (
              <div key={approver.id} className="border border-gray-200 rounded-lg p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <UserCheck className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium text-gray-800">{approver.name}</span>
                      {getStatusIcon(approver.status)}
                    </div>
                    <div className="text-xs text-gray-600 mb-1">
                      {approver.role} • {approver.department}
                    </div>
                    <div className="flex flex-wrap gap-1 mb-2">
                      {approver.requiredFor.map((req, idx) => (
                        <span key={idx} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                          {req}
                        </span>
                      ))}
                    </div>
                    {approver.comments && (
                      <p className="text-xs text-gray-700 italic mb-1">"{approver.comments}"</p>
                    )}
                    {approver.aiRecommendation && (
                      <div className="flex items-center gap-2 mt-2">
                        <Shield className="h-3 w-3 text-purple-500" />
                        <span className="text-xs text-gray-600">
                          AI: <span className={cn("font-medium", getAIRecommendationColor(approver.aiRecommendation))}>
                            {approver.aiRecommendation}
                          </span>
                          <span className="text-purple-600 ml-1">({approver.aiConfidence}%)</span>
                        </span>
                      </div>
                    )}
                  </div>
                  <span className={cn(
                    "text-xs px-2 py-1 rounded-full font-medium ml-2",
                    getStatusColor(approver.status)
                  )}>
                    {approver.status}
                  </span>
                </div>
                {workflow?.type === 'sequential' && index < approvers.length - 1 && (
                  <div className="flex justify-center mt-2">
                    <div className="w-px h-4 bg-gray-300" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* AI Analysis Panel */}
        {aiAnalysis && (
          <div className="mt-4 bg-purple-50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">AI Analysis</span>
              <span className="text-xs text-purple-600 ml-auto">
                {aiAnalysis.confidence}% confidence
              </span>
            </div>
            <div className="text-xs text-purple-700 space-y-1">
              <p className="font-medium">{aiAnalysis.recommendation}</p>
              <p>Est. approval time: {aiAnalysis.estimatedApprovalTime}</p>
              {aiAnalysis.bottlenecks.length > 0 && (
                <div className="mt-2">
                  <span className="font-medium">Potential bottlenecks:</span>
                  <ul className="mt-1 ml-4 list-disc">
                    {aiAnalysis.bottlenecks.map((bottleneck: string, idx: number) => (
                      <li key={idx}>{bottleneck}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-4 flex gap-2">
          <button className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
            Send Reminders
          </button>
          <button className="flex-1 px-3 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium">
            View History
          </button>
        </div>
      </div>
    </div>
  );
}