import React from 'react';
import { cn } from '../lib/utils';

interface ServiceCardProps {
  name: string;
  icon: React.ReactNode;
  description: string;
  onClick: () => void;
  className?: string;
}

export function ServiceCard({ name, icon, description, onClick, className }: ServiceCardProps) {
  return (
    <div
      className={cn(
        "p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-center gap-4">
        <div className="p-3 bg-blue-100 rounded-lg">
          {icon}
        </div>
        <div>
          <h3 className="text-lg font-semibold">{name}</h3>
          <p className="text-gray-600 text-sm">{description}</p>
        </div>
      </div>
    </div>
  );
}