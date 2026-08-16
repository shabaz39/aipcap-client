import React, { useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { 
  AlertCircle, 
  TrendingUp, 
  Shield, 
  AlertTriangle,
  Brain,
  BarChart3,
  Zap,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { DemoModeBadge } from './DemoModeBadge';

interface RiskFactor {
  id: string;
  category: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  likelihood: number;
  impact: number;
  score: number;
  mitigation: string;
  aiConfidence: number;
}

interface RiskAssessmentNodeProps {
  data: {
    label: string;
    industry?: string;
    documentType?: string;
    onDelete?: () => void;
  };
  isConnectable?: boolean;
}

// The backend has no risk-scoring endpoint — there's nothing to wire this up to
// yet. Results below are simulated, not real ML output.
export function RiskAssessmentNode({ data, isConnectable }: RiskAssessmentNodeProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [riskFactors, setRiskFactors] = useState<RiskFactor[]>([]);
  const [overallRiskScore, setOverallRiskScore] = useState(0);
  const [aiInsights, setAiInsights] = useState<string[]>([]);

  useEffect(() => {
    if (data.documentType) {
      analyzeRisks();
    }
  }, [data.documentType]);

  const analyzeRisks = async () => {
    setIsAnalyzing(true);
    
    // Simulate AI analysis
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const risks: RiskFactor[] = [
      {
        id: '1',
        category: 'Regulatory Compliance',
        description: 'Incomplete substantial equivalence documentation',
        severity: 'high',
        likelihood: 0.3,
        impact: 0.9,
        score: 27,
        mitigation: 'Enhance predicate device comparison with additional clinical data',
        aiConfidence: 94.5
      },
      {
        id: '2',
        category: 'Data Privacy',
        description: 'Potential HIPAA violations in clinical trial data',
        severity: 'critical',
        likelihood: 0.2,
        impact: 1.0,
        score: 20,
        mitigation: 'Implement automated PII/PHI redaction before submission',
        aiConfidence: 97.2
      },
      {
        id: '3',
        category: 'Technical',
        description: 'Software validation gaps in embedded firmware',
        severity: 'medium',
        likelihood: 0.4,
        impact: 0.6,
        score: 24,
        mitigation: 'Complete IEC 62304 compliance documentation',
        aiConfidence: 89.8
      },
      {
        id: '4',
        category: 'Financial',
        description: 'Potential delay costs due to regulatory feedback',
        severity: 'medium',
        likelihood: 0.5,
        impact: 0.7,
        score: 35,
        mitigation: 'Pre-submission meeting with FDA to clarify requirements',
        aiConfidence: 85.3
      },
      {
        id: '5',
        category: 'Operational',
        description: 'Quality system audit findings',
        severity: 'low',
        likelihood: 0.3,
        impact: 0.4,
        score: 12,
        mitigation: 'Update CAPA procedures and training records',
        aiConfidence: 91.7
      }
    ];
    
    setRiskFactors(risks);
    
    // Calculate overall risk score
    const avgScore = risks.reduce((sum, risk) => sum + risk.score, 0) / risks.length;
    setOverallRiskScore(avgScore);
    
    // Generate AI insights
    setAiInsights([
      'Critical regulatory gaps identified - recommend immediate remediation',
      'Data privacy controls need strengthening before submission',
      'Consider engaging regulatory consultant for pre-submission strategy',
      '85% probability of successful submission after implementing mitigations'
    ]);
    
    setIsAnalyzing(false);
  };

  const getRiskColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-100';
      case 'high':
        return 'text-orange-600 bg-orange-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'low':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getRiskLevel = (score: number) => {
    if (score >= 40) return { level: 'Critical', color: 'text-red-600' };
    if (score >= 25) return { level: 'High', color: 'text-orange-600' };
    if (score >= 15) return { level: 'Medium', color: 'text-yellow-600' };
    return { level: 'Low', color: 'text-green-600' };
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 w-[400px] relative group">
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
            <AlertCircle className="h-5 w-5 text-orange-600" />
            <div className="text-lg font-semibold text-gray-800">
              AI Risk Assessment
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DemoModeBadge reason="No risk-scoring endpoint exists on the backend yet — results are simulated." />
            <Brain className="h-4 w-4 text-purple-500" />
            <span className="text-xs text-purple-600 font-medium">
              ML Risk Model v2.1
            </span>
          </div>
        </div>

        {/* Overall Risk Score */}
        {overallRiskScore > 0 && (
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Overall Risk Score</span>
              <BarChart3 className="h-4 w-4 text-gray-500" />
            </div>
            <div className="flex items-end gap-4">
              <div className="text-3xl font-bold">
                <span className={getRiskLevel(overallRiskScore).color}>
                  {overallRiskScore.toFixed(0)}
                </span>
                <span className="text-lg text-gray-500">/100</span>
              </div>
              <div className="flex-1">
                <div className="text-sm font-medium mb-1">
                  Risk Level: <span className={getRiskLevel(overallRiskScore).color}>
                    {getRiskLevel(overallRiskScore).level}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={cn(
                      "h-2 rounded-full transition-all duration-500",
                      overallRiskScore >= 40 ? 'bg-red-500' :
                      overallRiskScore >= 25 ? 'bg-orange-500' :
                      overallRiskScore >= 15 ? 'bg-yellow-500' :
                      'bg-green-500'
                    )}
                    style={{ width: `${overallRiskScore}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Risk Analysis */}
        {isAnalyzing ? (
          <div className="flex items-center justify-center h-40">
            <div className="text-center">
              <Shield className="h-8 w-8 text-orange-500 animate-pulse mx-auto mb-2" />
              <p className="text-sm text-gray-600">Analyzing risk factors...</p>
              <p className="text-xs text-gray-500 mt-1">Using advanced ML models</p>
            </div>
          </div>
        ) : riskFactors.length > 0 ? (
          <>
            {/* Risk Factors */}
            <div className="space-y-2 max-h-48 overflow-y-auto mb-4">
              {riskFactors.map((risk) => (
                <div key={risk.id} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle className={cn(
                          "h-4 w-4",
                          risk.severity === 'critical' ? 'text-red-500' :
                          risk.severity === 'high' ? 'text-orange-500' :
                          risk.severity === 'medium' ? 'text-yellow-500' :
                          'text-green-500'
                        )} />
                        <span className="text-sm font-medium text-gray-800">{risk.category}</span>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{risk.description}</p>
                    </div>
                    <span className={cn(
                      "text-xs px-2 py-1 rounded-full font-medium",
                      getRiskColor(risk.severity)
                    )}>
                      {risk.score}
                    </span>
                  </div>
                  <div className="bg-blue-50 rounded p-2">
                    <div className="flex items-start gap-1">
                      <Zap className="h-3 w-3 text-blue-600 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-xs text-blue-800 font-medium">Mitigation:</p>
                        <p className="text-xs text-blue-700">{risk.mitigation}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex gap-4 text-xs text-gray-500">
                      <span>Likelihood: {(risk.likelihood * 100).toFixed(0)}%</span>
                      <span>Impact: {(risk.impact * 10).toFixed(1)}/10</span>
                    </div>
                    <span className="text-xs text-purple-600">
                      AI: {risk.aiConfidence}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* AI Insights */}
            {aiInsights.length > 0 && (
              <div className="bg-purple-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="h-4 w-4 text-purple-600" />
                  <span className="text-sm font-medium text-purple-800">AI Insights</span>
                </div>
                <ul className="space-y-1">
                  {aiInsights.map((insight, idx) => (
                    <li key={idx} className="text-xs text-purple-700 flex items-start gap-1">
                      <span className="text-purple-500 mt-0.5">•</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Shield className="h-12 w-12 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">Ready for risk analysis</p>
            <p className="text-xs mt-1">Connect compliance data to assess risks</p>
          </div>
        )}

        {/* Action Buttons */}
        {riskFactors.length > 0 && (
          <div className="mt-4 flex gap-2">
            <button className="flex-1 px-3 py-2 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium">
              Generate Mitigation Plan
            </button>
            <button className="px-3 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
              <TrendingUp className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}