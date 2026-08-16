import { create } from 'zustand';

export interface Step {
  id: string;
  type: 'trigger' | 'action';
  service: string;
  action: string;
  config: Record<string, any>;
}

interface WorkflowState {
  steps: Step[];
  addStep: (step: Step) => void;
  removeStep: (id: string) => void;
  reorderSteps: (steps: Step[]) => void;
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  steps: [],
  addStep: (step) => set((state) => ({ steps: [...state.steps, step] })),
  removeStep: (id) => set((state) => ({ steps: state.steps.filter((step) => step.id !== id) })),
  reorderSteps: (steps) => set({ steps }),
}));