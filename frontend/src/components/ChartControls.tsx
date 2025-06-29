import React from 'react';
import { Button } from './Button';
import html2canvas from 'html2canvas';

interface ChartControlsProps {
  viewMode: 'table' | 'chart';
  onViewModeChange: (mode: 'table' | 'chart') => void;
  selectedGroup: string;
}

export const ChartControls: React.FC<ChartControlsProps> = React.memo(({
  viewMode,
  onViewModeChange,
  selectedGroup
}) => {
  // Export chart as PNG using html2canvas
  const exportChartAsPNG = async () => {
    try {
      // Find the chart container that holds everything
      const chartContainer = document.querySelector('.data-pane__chart-container');
      if (!chartContainer) {
        console.error('Chart container not found');
        return;
      }

      // Use html2canvas to capture the entire chart container
      const canvas = await html2canvas(chartContainer as HTMLElement, {
        useCORS: true,
        allowTaint: true
      });

      // Convert canvas to blob and download
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${selectedGroup}-chart.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
      }, 'image/png');
    } catch (error) {
      console.error('Error exporting chart:', error);
    }
  };

  return (
    <div className="data-pane__controls" role="tablist" aria-label="Data view controls">
      <Button
        variant={viewMode === 'table' ? 'primary' : 'secondary'}
        size="small"
        onClick={() => onViewModeChange('table')}
        role="tab"
        aria-selected={viewMode === 'table'}
        aria-label="Switch to table view"
      >
        📋 Table
      </Button>
      <Button
        variant={viewMode === 'chart' ? 'primary' : 'secondary'}
        size="small"
        onClick={() => onViewModeChange('chart')}
        role="tab"
        aria-selected={viewMode === 'chart'}
        aria-label="Switch to chart view"
      >
        📊 Chart
      </Button>
      {viewMode === 'chart' && (
        <Button
          variant="secondary"
          size="small"
          onClick={exportChartAsPNG}
          aria-label="Export chart as PNG image"
        >
          📷 Export Chart
        </Button>
      )}
    </div>
  );
});