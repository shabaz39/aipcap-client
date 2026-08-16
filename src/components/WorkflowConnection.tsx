import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface WorkflowConnectionProps {
  onEdit?: () => void;
}

export function WorkflowConnection({ onEdit }: WorkflowConnectionProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      className="absolute left-1/2 -translate-x-1/2 h-12 flex items-center justify-center w-full group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`w-px h-full transition-colors duration-200 ${isHovered ? 'bg-blue-400' : 'bg-gray-200'}`} />
      <div 
        className={`absolute top-1/2 -translate-y-1/2 p-2 rounded-full border transition-all duration-200 cursor-pointer
          ${isHovered ? 'bg-blue-50 border-blue-400 scale-110' : 'bg-white border-gray-200'}`}
        onClick={onEdit}
      >
        <ArrowRight className={`h-4 w-4 transition-colors duration-200 ${isHovered ? 'text-blue-500' : 'text-gray-400'}`} />
      </div>
    </div>
  );
}