import React from 'react';
import type { ConnectionConfig } from '../types/connection';

interface ConnectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: ConnectionConfig) => void;
}

export function ConnectionDialog({ isOpen, onClose, onSave }: ConnectionDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-[480px]">
        <h3 className="text-lg font-semibold mb-4">Configure Connection</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Condition
            </label>
            <select className="w-full rounded-md border border-gray-300 shadow-sm px-3 py-2">
              <option>Always</option>
              <option>If condition matches</option>
              <option>If condition does not match</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Delay
            </label>
            <div className="flex gap-2">
              <input 
                type="number" 
                min="0"
                className="w-20 rounded-md border border-gray-300 shadow-sm px-3 py-2"
              />
              <select className="rounded-md border border-gray-300 shadow-sm px-3 py-2">
                <option>seconds</option>
                <option>minutes</option>
                <option>hours</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md border border-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave({
                condition: 'Always', // or the selected value from the dropdown
                delay: {
                  value: 0,
                  unit: 'seconds'
                }
              });
                            onClose();
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}