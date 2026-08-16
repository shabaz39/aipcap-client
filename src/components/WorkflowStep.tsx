import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X } from 'lucide-react';
import { cn } from '../lib/utils';
import type { Step } from '../store/workflow';
import { WorkflowConnection } from './WorkflowConnection';

interface WorkflowStepProps {
  step: Step;
  onRemove: () => void;
  isLast: boolean;
  onEditConnection?: () => void;
}

export function WorkflowStep({ step, onRemove, isLast, onEditConnection }: WorkflowStepProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div className="relative">
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          "flex items-center gap-4 p-4 bg-white rounded-lg shadow-sm border border-gray-200",
          step.type === 'trigger' ? "border-l-4 border-l-blue-500" : "border-l-4 border-l-green-500"
        )}
      >
        <button
          className="cursor-grab hover:bg-gray-100 p-1 rounded"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-5 w-5 text-gray-400" />
        </button>

        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-500">
              {step.type === 'trigger' ? 'When this happens...' : 'Do this...'}
            </span>
          </div>
          <div className="mt-1">
            <h4 className="font-medium">{step.service}</h4>
            <p className="text-sm text-gray-600">{step.action}</p>
          </div>
        </div>

        <button
          onClick={onRemove}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <X className="h-5 w-5 text-gray-400" />
        </button>
      </div>

      {!isLast && (
        <WorkflowConnection onEdit={onEditConnection} />
      )}
    </div>
  );
}