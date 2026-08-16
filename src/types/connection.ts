// src/types/connection.ts (recommended place)
export interface ConnectionConfig {
    condition: 'Always' | 'If condition matches' | 'If condition does not match';
    delay?: {
      value: number;
      unit: 'seconds' | 'minutes' | 'hours';
    };
  }
  