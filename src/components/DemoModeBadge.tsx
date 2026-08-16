import { FlaskConical } from 'lucide-react';

interface DemoModeBadgeProps {
  reason: string;
}

export function DemoModeBadge({ reason }: DemoModeBadgeProps) {
  return (
    <span
      title={reason}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300"
    >
      <FlaskConical className="h-3 w-3" />
      Demo Mode
    </span>
  );
}
