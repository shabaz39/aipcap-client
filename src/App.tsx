import { useCallback, useEffect, useState } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { FileText, ClipboardCheck, AlertCircle, CheckCircle2, MessageSquare, Database, ListChecks } from 'lucide-react';
import { DocumentIntakeNode } from './components/DocumentIntakeNode';
import type { DocumentAnalysis } from './components/DocumentIntakeNode';
import { ComplianceNode } from './components/ComplianceNode';
import { RiskAssessmentNode } from './components/RiskAssessmentNode';
import { ApprovalNode } from './components/ApprovalNode';
import { NotificationNode } from './components/NotificationNode';
import { ServiceCard } from './components/ServiceCard';
import { DocumentPromptEditor } from './components/DocumentPromptEditor';
import { SOPEngine } from './components/SOPEngine';
import { SOPRuleBuilder } from './components/SOPRuleBuilder';

const services = [
  { 
    name: 'Document Intake', 
    icon: <FileText className="h-6 w-6 text-gray-700" />, 
    description: 'When a new document is uploaded'
  },
  { 
    name: 'Compliance Check', 
    icon: <ClipboardCheck className="h-6 w-6 text-gray-700" />, 
    description: 'Verify document against compliance rules'
  },
  { 
    name: 'Risk Assessment', 
    icon: <AlertCircle className="h-6 w-6 text-gray-700" />, 
    description: 'Evaluate potential risks and issues'
  },
  { 
    name: 'Approval', 
    icon: <CheckCircle2 className="h-6 w-6 text-gray-700" />, 
    description: 'Send for review and approval'
  },
  { 
    name: 'Notification', 
    icon: <MessageSquare className="h-6 w-6 text-gray-700" />, 
    description: 'Send status notifications'
  },
];

const nodeTypes = {
  documentintake: DocumentIntakeNode,
  compliancecheck: ComplianceNode,
  riskassessment: RiskAssessmentNode,
  approval: ApprovalNode,
  notification: NotificationNode,
};

interface DocumentConfig {
  name: string;
  content: string;
  type: string;
  originalFile?: File;
}

interface NodeDocumentData {
  analyses: DocumentAnalysis[];
  documentContents: Array<[string, { content: string; type: string; file?: File }]>;
}

function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [showSOPEngine, setShowSOPEngine] = useState(false);
  const [showSOPRuleBuilder, setShowSOPRuleBuilder] = useState(false);
  const [currentDocument, setCurrentDocument] = useState<DocumentConfig | null>(null);
  const [documentPrompts, setDocumentPrompts] = useState<Map<string, string>>(new Map());
  const [nodeDocumentData, setNodeDocumentData] = useState<Map<string, NodeDocumentData>>(new Map());

  const handleDeleteNode = useCallback((nodeId: string) => {
    setNodes((nds) => nds.filter((node) => node.id !== nodeId));
    setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
    // Clean up any stored data for the deleted node
    setNodeDocumentData(prev => {
      const newMap = new Map(prev);
      newMap.delete(nodeId);
      return newMap;
    });
  }, [setNodes, setEdges]);

  // Propagate completed document ids from Document Intake nodes to any
  // directly-connected downstream Compliance Check node, via the same
  // edges shown on the canvas. Node data otherwise never changes after
  // creation, so this is what makes an edge actually mean something.
  useEffect(() => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.type !== 'compliancecheck') return node;

        const upstreamNodeIds = edges
          .filter((edge) => edge.target === node.id)
          .map((edge) => edge.source);

        const documentIds = upstreamNodeIds.flatMap((upstreamId) => {
          const data = nodeDocumentData.get(upstreamId);
          if (!data) return [];
          return data.analyses
            .filter((a): a is DocumentAnalysis & { backend: { status: 'completed' } } => a.backend.status === 'completed')
            .map((a) => a.backend.document.id);
        });

        if (JSON.stringify(documentIds) === JSON.stringify(node.data.documentIds || [])) {
          return node;
        }
        return { ...node, data: { ...node.data, documentIds } };
      })
    );
  }, [nodeDocumentData, edges, setNodes]);

  // Initialize with nodes
  useState(() => {
    const initialNodes: Node[] = [
      {
        id: '1',
        type: 'documentintake',
        position: { x: 100, y: 200 },
        data: { 
          label: 'Document Intake',
          onDelete: () => handleDeleteNode('1'),
          onFileUpload: (files: File[]) => {
            console.log('Files uploaded:', files);
          },
          onConfigurePrompt: (document: DocumentConfig) => {
            setCurrentDocument(document);
            setShowPromptEditor(true);
          },
          onDataUpdate: (nodeId: string, data: NodeDocumentData) => {
            setNodeDocumentData(prev => new Map(prev).set(nodeId, data));
          },
          savedData: nodeDocumentData.get('1')
        },
      },
      {
        id: '2',
        type: 'compliancecheck',
        position: { x: 450, y: 200 },
        data: {
          label: 'Compliance Check',
          onDelete: () => handleDeleteNode('2'),
        },
      },
      {
        id: '3',
        type: 'riskassessment',
        position: { x: 800, y: 200 },
        data: { 
          label: 'Risk Assessment',
          onDelete: () => handleDeleteNode('3'),
          industry: 'Medical Device',
          documentType: '510(k) Submission'
        },
      },
      {
        id: '4',
        type: 'approval',
        position: { x: 450, y: 400 },
        data: { 
          label: 'Approval',
          onDelete: () => handleDeleteNode('4'),
          workflowType: 'FDA Submission',
          complianceLevel: 'High'
        },
      },
      {
        id: '5',
        type: 'notification',
        position: { x: 800, y: 400 },
        data: { 
          label: 'Notification',
          onDelete: () => handleDeleteNode('5'),
          triggerEvent: 'Approval Complete',
          complianceType: 'FDA'
        },
      },
    ];

    const initialEdges: Edge[] = [
      { 
        id: 'e1-2', 
        source: '1', 
        target: '2', 
        animated: true,
        style: { stroke: '#2563eb' },
      },
      { 
        id: 'e2-3', 
        source: '2', 
        target: '3', 
        animated: true,
        style: { stroke: '#2563eb' },
      },
      { 
        id: 'e3-4', 
        source: '3', 
        target: '4', 
        animated: true,
        style: { stroke: '#2563eb' },
      },
      { 
        id: 'e4-5', 
        source: '4', 
        target: '5', 
        animated: true,
        style: { stroke: '#2563eb' },
      },
    ];

    setNodes(initialNodes);
    setEdges(initialEdges);
  });

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(
      { ...params, animated: true, style: { stroke: '#2563eb' } },
      eds
    )),
    [setEdges]
  );

  const handleAddStep = (service: string, type: 'trigger' | 'action') => {
    const nodeId = crypto.randomUUID();
    const nodeType = service.toLowerCase().replace(/\s+/g, '');
    
    const newNode: Node = {
      id: nodeId,
      type: nodeType,
      position: { 
        x: Math.random() * 500 + 100, 
        y: Math.random() * 300 + 100 
      },
      data: {
        label: service,
        type,
        onDelete: () => handleDeleteNode(nodeId),
        ...(service === 'Document Intake' && {
          onFileUpload: (files: File[]) => {
            console.log('Files uploaded:', files);
          },
          onConfigurePrompt: (document: DocumentConfig) => {
            setCurrentDocument(document);
            setShowPromptEditor(true);
          },
          onDataUpdate: (nodeId: string, data: NodeDocumentData) => {
            setNodeDocumentData(prev => new Map(prev).set(nodeId, data));
          },
          savedData: nodeDocumentData.get(nodeId)
        }),
        ...(service === 'Risk Assessment' && {
          industry: 'Medical Device',
          documentType: '510(k) Submission'
        }),
        ...(service === 'Approval' && {
          workflowType: 'FDA Submission',
          complianceLevel: 'High'
        }),
        ...(service === 'Notification' && {
          triggerEvent: 'Process Complete',
          complianceType: 'FDA'
        })
      },
    };
    setNodes((nds) => [...nds, newNode]);
  };

  const handleSavePrompt = (prompt: string) => {
    if (currentDocument) {
      setDocumentPrompts(new Map(documentPrompts).set(currentDocument.name, prompt));
      console.log(`Saved prompt for ${currentDocument.name}:`, prompt);
      setShowPromptEditor(false);
      setCurrentDocument(null);
    }
  };

  if (showPromptEditor && currentDocument) {
    return (
      <DocumentPromptEditor
        document={currentDocument}
        onBack={() => {
          setShowPromptEditor(false);
          setCurrentDocument(null);
        }}
        onSavePrompt={handleSavePrompt}
      />
    );
  }

  if (showSOPEngine) {
    return (
      <SOPEngine
        onClose={() => setShowSOPEngine(false)}
      />
    );
  }

  if (showSOPRuleBuilder) {
    return (
      <SOPRuleBuilder
        onClose={() => setShowSOPRuleBuilder(false)}
      />
    );
  }

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-800">
            AI Compliance Automation Platform
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSOPEngine(true)}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Database className="h-4 w-4" />
              SOP Engine
            </button>
            <button
              onClick={() => setShowSOPRuleBuilder(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <ListChecks className="h-4 w-4" />
              Rule Builder
            </button>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              Save Workflow
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Main Flow Area */}
        <div className="flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            className="bg-gray-50"
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>

        {/* Services Sidebar */}
        <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4">Compliance Building Blocks</h2>
            <div className="space-y-4">
              {services.map((service) => (
                <ServiceCard
                  key={service.name}
                  name={service.name}
                  icon={service.icon}
                  description={service.description}
                  onClick={() => handleAddStep(service.name, services.indexOf(service) === 0 ? 'trigger' : 'action')}
                />
              ))}
            </div>
            
            {/* Platform Metrics */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Platform Benefits</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Processing Time</span>
                  <span className="font-medium text-green-600">-90%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Accuracy</span>
                  <span className="font-medium text-blue-600">99.9%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Cost Reduction</span>
                  <span className="font-medium text-purple-600">75%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Audit Coverage</span>
                  <span className="font-medium text-orange-600">100%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;