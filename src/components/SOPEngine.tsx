import React, { useState } from 'react';
import { 
  FileText, 
  Shield, 
  Globe, 
  Building, 
  Scale, 
  Sparkles, 
  AlertCircle,
  CheckCircle,
  ClipboardCheck,
  FileSearch,
  Send,
  Database,
  Activity
} from 'lucide-react';
import { cn } from '../lib/utils';
import { DemoModeBadge } from './DemoModeBadge';

interface SOPData {
  documentType: string;
  productCategory: string;
  regulatoryFramework: string;
  country: string;
  marketplace: string;
  complianceStandards: string[];
  criticalParameters: string;
  approvalProcess: string;
  dataRequirements: string;
  riskFactors: string;
}

interface WorkflowStep {
  id: string;
  name: string;
  type: 'trigger' | 'action';
  description: string;
  icon: React.ReactNode;
  config?: {
    [key: string]: string | number | boolean | string[] | number[] | boolean[];
  };}

interface AIAnalysisResult {
  summary: string;
  recommendedSteps: WorkflowStep[];
  complianceChecks: string[];
  risks: string[];
  automationOpportunities: string[];
}

const fdaExample: SOPData = {
  documentType: "510(k) Premarket Notification Submission",
  productCategory: "Class II Medical Device - Digital Thermometer",
  regulatoryFramework: "FDA 21 CFR Part 820 - Quality System Regulation",
  country: "United States",
  marketplace: "Healthcare / Medical Device Market",
  complianceStandards: [
    "ISO 13485:2016 - Medical Device Quality Management",
    "IEC 60601-1 - Medical Electrical Equipment Safety",
    "FDA Guidance on Software as Medical Device (SaMD)",
    "HIPAA Compliance for Patient Data"
  ],
  criticalParameters: `- Device Classification: Class II (Moderate Risk)
- Substantial Equivalence: Must demonstrate equivalence to predicate device
- Clinical Data Requirements: Performance testing data, biocompatibility studies
- Labeling Requirements: User manual, warnings, intended use statement
- Quality System: Design controls, production controls, corrective actions
- Software Validation: IEC 62304 compliance for embedded software`,
  approvalProcess: `1. Pre-Submission Meeting (Q-Sub) with FDA - Optional but recommended
2. Prepare 510(k) submission with all required sections
3. FDA Administrative Review (15 days)
4. Substantive Review (60-90 days)
5. Additional Information requests (if needed)
6. FDA Decision: Substantially Equivalent (SE) or Not Substantially Equivalent (NSE)`,
  dataRequirements: `- Device Description and Intended Use
- Predicate Device Comparison Table
- Performance Data (bench testing, animal testing if applicable)
- Biocompatibility Testing per ISO 10993
- Electrical Safety and EMC Testing Reports
- Software Verification and Validation Documentation
- Sterilization Validation (if applicable)
- Shelf Life/Stability Testing
- Clinical Data (if required)`,
  riskFactors: `- Measurement Accuracy: ±0.1°C tolerance requirement
- Battery Safety: IEC 62133 compliance
- Biocompatibility: Patient contact materials must pass ISO 10993 tests
- Electromagnetic Interference: Must not affect other medical devices
- Software Bugs: Could lead to incorrect temperature readings
- Cybersecurity: If device has wireless connectivity`
};

// The backend has no SOP/workflow-generation endpoint — there's nothing to
// wire this up to yet. The generated workflow below is simulated.
export function SOPEngine({ onClose }: { onClose: () => void }) {
  const [sopData, setSopData] = useState<SOPData>(fdaExample);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(null);

  const handleInputChange = (field: keyof SOPData, value: string | string[]) => {
    setSopData(prev => ({ ...prev, [field]: value }));
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    
    // Simulate AI analysis
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const result: AIAnalysisResult = {
      summary: "Based on FDA 510(k) requirements for Class II medical devices, this workflow requires comprehensive document validation, quality system compliance checks, and multi-stage review processes. The system should emphasize traceability, version control, and regulatory compliance throughout.",
      recommendedSteps: [
        {
          id: '1',
          name: 'Document Intake',
          type: 'trigger',
          description: 'Receive and classify 510(k) submission documents',
          icon: <FileText className="h-5 w-5" />,
          config: {
            documentTypes: ['Device Description', 'Test Reports', 'Labeling', 'Predicate Comparison'],
            validationRules: ['File naming convention', 'Document completeness', 'Version control']
          }
        },
        {
          id: '2',
          name: 'Compliance Pre-Check',
          type: 'action',
          description: 'Validate against FDA checklist and format requirements',
          icon: <ClipboardCheck className="h-5 w-5" />,
          config: {
            checklistItems: ['Administrative completeness', 'Required sections present', 'Proper formatting'],
            standards: ['21 CFR 807.87', 'FDA guidance documents']
          }
        },
        {
          id: '3',
          name: 'Technical Review',
          type: 'action',
          description: 'Engineering and scientific assessment of device data',
          icon: <FileSearch className="h-5 w-5" />,
          config: {
            reviewAreas: ['Performance testing', 'Biocompatibility', 'Software validation', 'EMC testing'],
            expertiseRequired: ['Biomedical engineer', 'Quality engineer', 'Regulatory specialist']
          }
        },
        {
          id: '4',
          name: 'Risk Assessment',
          type: 'action',
          description: 'Evaluate device risks and mitigation strategies',
          icon: <AlertCircle className="h-5 w-5" />,
          config: {
            riskCategories: ['Patient safety', 'Device malfunction', 'Cybersecurity', 'Use errors'],
            standards: ['ISO 14971', 'FDA risk guidance']
          }
        },
        {
          id: '5',
          name: 'Quality System Verification',
          type: 'action',
          description: 'Confirm QMS compliance with 21 CFR Part 820',
          icon: <Shield className="h-5 w-5" />,
          config: {
            qmsElements: ['Design controls', 'Document controls', 'CAPA system', 'Management review'],
            auditTrail: true
          }
        },
        {
          id: '6',
          name: 'Regulatory Approval',
          type: 'action',
          description: 'Final review and submission preparation',
          icon: <CheckCircle className="h-5 w-5" />,
          config: {
            approvers: ['Regulatory Affairs Manager', 'Quality Director'],
            submissionFormat: ['eCopy', 'FDA ESG format']
          }
        },
        {
          id: '7',
          name: 'FDA Submission',
          type: 'action',
          description: 'Submit to FDA CDRH via electronic gateway',
          icon: <Send className="h-5 w-5" />,
          config: {
            submissionMethod: 'FDA ESG',
            tracking: 'K-number assignment',
            notifications: ['Submission confirmation', 'Administrative review status']
          }
        }
      ],
      complianceChecks: [
        "Predicate device comparison completeness",
        "Performance data meets FDA guidance requirements",
        "Biocompatibility testing per ISO 10993 series",
        "Software lifecycle documentation per IEC 62304",
        "Labeling compliance with 21 CFR Part 801",
        "Quality system regulation compliance (21 CFR Part 820)"
      ],
      risks: [
        "Incomplete substantial equivalence argument",
        "Missing required test data",
        "Software validation gaps",
        "Inadequate clinical evidence",
        "Non-compliance with consensus standards"
      ],
      automationOpportunities: [
        "Automated document completeness checking",
        "AI-powered predicate device matching",
        "Automated FDA database searches for similar devices",
        "Smart checklist validation against FDA requirements",
        "Automated generation of comparison tables",
        "Real-time compliance status dashboard"
      ]
    };
    
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Database className="h-6 w-6 text-blue-600" />
            <div>
              <h1 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                SOP Engine
                <DemoModeBadge reason="No SOP/workflow-generation endpoint exists on the backend yet — generated output is simulated." />
              </h1>
              <p className="text-sm text-gray-600">Define your Standard Operating Procedure</p>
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

      <div className="flex-1 flex overflow-hidden">
        {/* SOP Form */}
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Document Type */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-800">Document Information</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Document Type
                  </label>
                  <input
                    type="text"
                    value={sopData.documentType}
                    onChange={(e) => handleInputChange('documentType', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 510(k) Submission, Clinical Trial Protocol"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Category
                  </label>
                  <input
                    type="text"
                    value={sopData.productCategory}
                    onChange={(e) => handleInputChange('productCategory', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Medical Device, Pharmaceutical, Food Product"
                  />
                </div>
              </div>
            </div>

            {/* Regulatory Framework */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Scale className="h-5 w-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-800">Regulatory Framework</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Primary Regulation
                  </label>
                  <input
                    type="text"
                    value={sopData.regulatoryFramework}
                    onChange={(e) => handleInputChange('regulatoryFramework', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., FDA 21 CFR Part 820"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Compliance Standards
                  </label>
                  <textarea
                    value={sopData.complianceStandards.join('\n')}
                    onChange={(e) => handleInputChange('complianceStandards', e.target.value.split('\n').filter(s => s.trim()))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={4}
                    placeholder="List applicable standards (one per line)"
                  />
                </div>
              </div>
            </div>

            {/* Market Information */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Globe className="h-5 w-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-800">Market Information</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={sopData.country}
                    onChange={(e) => handleInputChange('country', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., United States"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Marketplace
                  </label>
                  <input
                    type="text"
                    value={sopData.marketplace}
                    onChange={(e) => handleInputChange('marketplace', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Healthcare Market"
                  />
                </div>
              </div>
            </div>

            {/* Critical Parameters */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="h-5 w-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-800">Critical Parameters</h2>
              </div>
              <textarea
                value={sopData.criticalParameters}
                onChange={(e) => handleInputChange('criticalParameters', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={6}
                placeholder="Describe critical parameters, requirements, and specifications"
              />
            </div>

            {/* Approval Process */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="h-5 w-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-800">Approval Process</h2>
              </div>
              <textarea
                value={sopData.approvalProcess}
                onChange={(e) => handleInputChange('approvalProcess', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={6}
                placeholder="Describe the approval workflow and stages"
              />
            </div>

            {/* Data Requirements */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Building className="h-5 w-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-800">Data Requirements</h2>
              </div>
              <textarea
                value={sopData.dataRequirements}
                onChange={(e) => handleInputChange('dataRequirements', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={6}
                placeholder="List required data, documentation, and evidence"
              />
            </div>

            {/* Risk Factors */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="h-5 w-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-800">Risk Factors</h2>
              </div>
              <textarea
                value={sopData.riskFactors}
                onChange={(e) => handleInputChange('riskFactors', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={6}
                placeholder="Identify potential risks and compliance challenges"
              />
            </div>

            {/* Analyze Button */}
            <div className="flex justify-center py-6">
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className={cn(
                  "flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors",
                  isAnalyzing
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : "bg-purple-600 text-white hover:bg-purple-700"
                )}
              >
                <Sparkles className="h-5 w-5" />
                {isAnalyzing ? "Analyzing..." : "Analyze with AIPacino"}
              </button>
            </div>
          </div>
        </div>

        {/* Analysis Results */}
        {analysisResult && (
          <div className="w-96 bg-white border-l border-gray-200 p-6 overflow-auto">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-500" />
                  AI Analysis
                </h3>
                <p className="text-sm text-gray-600">{analysisResult.summary}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-800 mb-3">Recommended Workflow Steps</h4>
                <div className="space-y-2">
                  {analysisResult.recommendedSteps.map((step) => (
                    <div key={step.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="mt-0.5">{step.icon}</div>
                      <div className="flex-1">
                        <div className="font-medium text-sm text-gray-800">{step.name}</div>
                        <div className="text-xs text-gray-600 mt-1">{step.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-800 mb-3">Compliance Checklist</h4>
                <ul className="space-y-1">
                  {analysisResult.complianceChecks.map((check, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>{check}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-medium text-gray-800 mb-3">Risk Considerations</h4>
                <ul className="space-y-1">
                  {analysisResult.risks.map((risk, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                      <AlertCircle className="h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                      <span>{risk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-medium text-gray-800 mb-3">Automation Opportunities</h4>
                <ul className="space-y-1">
                  {analysisResult.automationOpportunities.map((opp, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                      <Activity className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <span>{opp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                  Generate Workflow
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}