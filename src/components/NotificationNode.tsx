import React, { useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { 
  MessageSquare, 
  Mail, 
  Smartphone,
  Users,
  Bell,
  Send,
  CheckCircle,
   Clock,
  Zap,
  Brain,
  X,
  Globe,
  MessageCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { DemoModeBadge } from './DemoModeBadge';

interface NotificationChannel {
  id: string;
  type: 'email' | 'sms' | 'slack' | 'teams' | 'webhook' | 'in-app';
  name: string;
  icon: React.ReactNode;
  enabled: boolean;
  config?: {
    smtp?: string;
    port?: number;
    webhook?: string;
    provider?: string;
    url?: string;
    realtime?: boolean;
  };
}

interface NotificationTemplate {
  id: string;
  name: string;
  trigger: string;
  channels: string[];
  recipients: string[];
  priority: 'high' | 'medium' | 'low';
  aiGenerated: boolean;
  content: {
    subject: string;
    body: string;
    variables: string[];
  };
}

interface NotificationMetrics {
  sent: number;
  delivered: number;
  opened: number;
  failed: number;
  avgDeliveryTime: number;
}

interface NotificationNodeProps {
  data: {
    label: string;
    triggerEvent?: string;
    complianceType?: string;
    onDelete?: () => void;
  };
  isConnectable?: boolean;
}

// The backend has no notification-dispatch endpoint — there's nothing to wire
// this up to yet. Channels, templates, and metrics below are all simulated.
export function NotificationNode({ data, isConnectable }: NotificationNodeProps) {
  const [channels, setChannels] = useState<NotificationChannel[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [metrics, setMetrics] = useState<NotificationMetrics | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [isConfiguring, setIsConfiguring] = useState(false);

  useEffect(() => {
    initializeNotifications();
  }, []);

  const initializeNotifications = () => {
    // Initialize channels
    const availableChannels: NotificationChannel[] = [
      {
        id: '1',
        type: 'email',
        name: 'Email',
        icon: <Mail className="h-4 w-4" />,
        enabled: true,
        config: { smtp: 'smtp.company.com', port: 587 }
      },
      {
        id: '2',
        type: 'slack',
        name: 'Slack',
        icon: <MessageCircle className="h-4 w-4" />,
        enabled: true,
        config: { webhook: 'https://hooks.slack.com/...' }
      },
      {
        id: '3',
        type: 'teams',
        name: 'MS Teams',
        icon: <Users className="h-4 w-4" />,
        enabled: true,
        config: { webhook: 'https://teams.microsoft.com/...' }
      },
      {
        id: '4',
        type: 'sms',
        name: 'SMS',
        icon: <Smartphone className="h-4 w-4" />,
        enabled: false,
        config: { provider: 'Twilio' }
      },
      {
        id: '5',
        type: 'webhook',
        name: 'Webhook',
        icon: <Globe className="h-4 w-4" />,
        enabled: true,
        config: { url: 'https://api.company.com/notifications' }
      },
      {
        id: '6',
        type: 'in-app',
        name: 'In-App',
        icon: <Bell className="h-4 w-4" />,
        enabled: true,
        config: { realtime: true }
      }
    ];
    
    // Initialize templates
    const notificationTemplates: NotificationTemplate[] = [
      {
        id: '1',
        name: 'Compliance Check Complete',
        trigger: 'compliance_check_done',
        channels: ['email', 'slack', 'in-app'],
        recipients: ['regulatory-team', 'document-owner', 'qa-manager'],
        priority: 'high',
        aiGenerated: true,
        content: {
          subject: '✅ Compliance Check Complete: {{documentName}}',
          body: `The compliance check for {{documentName}} has been completed.

Status: {{status}}
Compliance Score: {{score}}%
Critical Issues: {{criticalCount}}
Warnings: {{warningCount}}

Key Findings:
{{findings}}

Next Steps:
{{nextSteps}}

View full report: {{reportLink}}`,
          variables: ['documentName', 'status', 'score', 'criticalCount', 'warningCount', 'findings', 'nextSteps', 'reportLink']
        }
      },
      {
        id: '2',
        name: 'Approval Required',
        trigger: 'approval_needed',
        channels: ['email', 'teams', 'sms'],
        recipients: ['approver', 'escalation-manager'],
        priority: 'high',
        aiGenerated: true,
        content: {
          subject: '🔔 Urgent: Approval Required for {{documentName}}',
          body: `Your approval is required for the following document:

Document: {{documentName}}
Type: {{documentType}}
Submitted by: {{submitter}}
Submission Date: {{date}}
Priority: {{priority}}

Summary:
{{summary}}

Compliance Status:
{{complianceStatus}}

Action Required:
Please review and approve/reject this submission within {{deadline}}.

Quick Actions:
[Approve] {{approveLink}}
[Reject] {{rejectLink}}
[Review Details] {{detailsLink}}`,
          variables: ['documentName', 'documentType', 'submitter', 'date', 'priority', 'summary', 'complianceStatus', 'deadline', 'approveLink', 'rejectLink', 'detailsLink']
        }
      },
      {
        id: '3',
        name: 'Risk Alert',
        trigger: 'high_risk_detected',
        channels: ['email', 'slack', 'webhook'],
        recipients: ['risk-team', 'compliance-officer', 'legal-team'],
        priority: 'high',
        aiGenerated: false,
        content: {
          subject: '⚠️ High Risk Alert: {{riskType}} in {{documentName}}',
          body: `A high-risk issue has been detected requiring immediate attention.

Risk Category: {{riskType}}
Risk Level: {{riskLevel}}
Document: {{documentName}}
Detection Time: {{timestamp}}

Risk Description:
{{riskDescription}}

Potential Impact:
{{impact}}

Recommended Actions:
{{recommendations}}

This is an automated alert. Please investigate immediately.`,
          variables: ['riskType', 'riskLevel', 'documentName', 'timestamp', 'riskDescription', 'impact', 'recommendations']
        }
      }
    ];
    
    // Initialize metrics
    const notificationMetrics: NotificationMetrics = {
      sent: 1247,
      delivered: 1198,
      opened: 876,
      failed: 49,
      avgDeliveryTime: 2.3
    };
    
    setChannels(availableChannels);
    setTemplates(notificationTemplates);
    setMetrics(notificationMetrics);
    setSelectedTemplate('1');
  };

  const toggleChannel = (channelId: string) => {
    setChannels(channels.map(ch => 
      ch.id === channelId ? { ...ch, enabled: !ch.enabled } : ch
    ));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'low':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const selectedTemplateData = templates.find(t => t.id === selectedTemplate);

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
            <MessageSquare className="h-5 w-5 text-purple-600" />
            <div className="text-lg font-semibold text-gray-800">
              Smart Notifications
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DemoModeBadge reason="No notification-dispatch endpoint exists on the backend yet — metrics are simulated." />
            <Zap className="h-4 w-4 text-yellow-500" />
            <span className="text-xs text-gray-600 font-medium">
              Real-time
            </span>
          </div>
        </div>

        {/* Metrics Dashboard */}
        {metrics && (
          <div className="grid grid-cols-4 gap-2 mb-4">
            <div className="text-center p-2 bg-gray-50 rounded">
              <div className="text-lg font-bold text-gray-800">{metrics.sent}</div>
              <div className="text-xs text-gray-600">Sent</div>
            </div>
            <div className="text-center p-2 bg-green-50 rounded">
              <div className="text-lg font-bold text-green-700">{metrics.delivered}</div>
              <div className="text-xs text-green-600">Delivered</div>
            </div>
            <div className="text-center p-2 bg-blue-50 rounded">
              <div className="text-lg font-bold text-blue-700">{metrics.opened}</div>
              <div className="text-xs text-blue-600">Opened</div>
            </div>
            <div className="text-center p-2 bg-red-50 rounded">
              <div className="text-lg font-bold text-red-700">{metrics.failed}</div>
              <div className="text-xs text-red-600">Failed</div>
            </div>
          </div>
        )}

        {/* Template Selector */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notification Template
          </label>
          <select 
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {templates.map(template => (
              <option key={template.id} value={template.id}>
                {template.name} {template.aiGenerated && '(AI)'}
              </option>
            ))}
          </select>
        </div>

        {/* Selected Template Details */}
        {selectedTemplateData && (
          <div className="bg-gray-50 rounded-lg p-3 mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-800">{selectedTemplateData.name}</span>
              </div>
              <span className={cn(
                "text-xs px-2 py-0.5 rounded-full font-medium",
                getPriorityColor(selectedTemplateData.priority)
              )}>
                {selectedTemplateData.priority}
              </span>
            </div>
            
            <div className="space-y-2 text-xs">
              <div>
                <span className="font-medium text-gray-700">Trigger:</span>
                <span className="ml-2 text-gray-600">{selectedTemplateData.trigger}</span>
              </div>
              
              <div>
                <span className="font-medium text-gray-700">Recipients:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {selectedTemplateData.recipients.map((recipient, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                      {recipient}
                    </span>
                  ))}
                </div>
              </div>

              {selectedTemplateData.aiGenerated && (
                <div className="flex items-center gap-1 text-purple-600">
                  <Brain className="h-3 w-3" />
                  <span>AI-generated content with dynamic personalization</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Notification Channels */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Notification Channels</span>
            <Clock className="h-4 w-4 text-gray-400" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {channels.map(channel => (
              <button
                key={channel.id}
                onClick={() => toggleChannel(channel.id)}
                className={cn(
                  "flex items-center justify-center gap-1 p-2 rounded-lg border transition-all",
                  channel.enabled 
                    ? "border-purple-300 bg-purple-50 text-purple-700"
                    : "border-gray-300 bg-white text-gray-500 hover:bg-gray-50"
                )}
              >
                {channel.icon}
                <span className="text-xs font-medium">{channel.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Delivery Status */}
        <div className="bg-blue-50 rounded-lg p-3 mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium text-blue-800">Delivery Performance</span>
            <CheckCircle className="h-4 w-4 text-blue-600" />
          </div>
          <div className="flex items-center justify-between text-xs text-blue-700">
            <span>Avg. Delivery Time</span>
            <span className="font-medium">{metrics?.avgDeliveryTime}s</span>
          </div>
          <div className="flex items-center justify-between text-xs text-blue-700">
            <span>Success Rate</span>
            <span className="font-medium">
              {metrics ? ((metrics.delivered / metrics.sent) * 100).toFixed(1) : 0}%
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button 
            onClick={() => setIsConfiguring(!isConfiguring)}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
          >
            <Send className="h-4 w-4" />
            Test Notification
          </button>
          <button className="flex-1 px-3 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium">
            Configure
          </button>
        </div>
      </div>
    </div>
  );
}