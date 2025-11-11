import { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import './BackendStatus.css';

interface BackendStatusProps {
  className?: string;
}

type StatusType = 'up' | 'down' | 'error';

interface StatusInfo {
  type: StatusType;
  text: string;
}

export function BackendStatus({ className = '' }: BackendStatusProps) {
  const [status, setStatus] = useState<StatusInfo>({ type: 'down', text: 'Checking...' });
  
  // Check if status indicator should be visible via URL parameter or if status is DOWN
  const urlParams = new URLSearchParams(window.location.search);
  const showStatus = urlParams.has('status') || status.type === 'down';

  const checkHealth = async () => {
    try {
      const response = await apiService.healthCheck();
      if (response.success) {
        setStatus({ type: 'up', text: 'Backend UP' });
      } else {
        const statusCode = response.code || 'Unknown';
        
        // Enhanced proxy now returns 503 for backend unreachable, other codes for backend errors
        if (response.code === 503) {
          setStatus({ type: 'down', text: 'Backend DOWN' });
          console.log('Backend is unreachable (service unavailable)');
        } else {
          // Backend reachable but returning error status
          setStatus({ type: 'error', text: `Backend: ${statusCode}` });
          console.log('Backend reachable but unhealthy:', response);
        }
      }
    } catch (error: any) {
      // Fallback for any unexpected errors
      console.log('Backend health check exception:', error);
      setStatus({ type: 'down', text: 'Backend DOWN' });
    }
  };

  useEffect(() => {
    // Always check health initially, but only set up interval if status param present
    checkHealth();
    
    if (urlParams.has('status')) {
      const interval = setInterval(checkHealth, 10000);
      return () => clearInterval(interval);
    }
  }, []);

  const getStatusColor = (type: StatusType): string => {
    switch (type) {
      case 'up': return '#00ff88';
      case 'down': return '#ff4444';
      case 'error': return '#ffaa00';
      default: return '#888888';
    }
  };

  // Don't render anything if status parameter is not present AND status is not DOWN
  if (!showStatus) {
    return null;
  }

  return (
    <div className={`backend-status ${className}`}>
      <div 
        className="status-dot"
        style={{
          backgroundColor: getStatusColor(status.type),
          boxShadow: `0 0 8px ${getStatusColor(status.type)}`
        }}
      />
      <span className="status-text">{status.text}</span>
    </div>
  );
}