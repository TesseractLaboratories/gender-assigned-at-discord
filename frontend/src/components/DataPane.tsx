import React, { useState } from 'react';
import { Button } from './Button';
import { ChartContainer } from './ChartContainer';
import { TableView } from './TableView';
import { ChartControls } from './ChartControls';
import { useChartData } from '../hooks/useChartData';
import type { CsvData } from '../types/api';

interface DataPaneProps {
  csvData: CsvData | null;
  selectedGroup: string;
  fileName?: string;
}

// Collapsible data pane component for displaying CSV data and charts
// Uses lazy rendering - content is only processed when pane is first opened
export const DataPane: React.FC<DataPaneProps> = React.memo(({
  csvData,
  selectedGroup,
  fileName
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasBeenOpened, setHasBeenOpened] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');
  const [advancedMode, setAdvancedMode] = useState(false);

  // Process chart data using custom hook with memoization
  const { chartData, probabilityColumns, headers, rows } = useChartData(csvData);
  
  // Convert readonly arrays to mutable for component props
  const mutableHeaders = [...headers];
  const mutableRows = rows.map(row => [...row]);

  // Handle expand/collapse with lazy initialization
  const handleToggleExpanded = () => {
    if (!isExpanded && !hasBeenOpened) {
      setHasBeenOpened(true);
    }
    setIsExpanded(!isExpanded);
  };


  return (
    <div className="data-pane">
      {/* Collapsible header */}
      <div className="data-pane__header-section">
        <div className="data-pane__header-left">
          <Button
            variant="secondary"
            size="medium"
            onClick={handleToggleExpanded}
            className="data-pane__toggle"
            aria-expanded={isExpanded}
            aria-controls="data-pane-content"
          >
            {isExpanded ? '▼' : '▶'} View {selectedGroup} Data
            {fileName && <span className="data-pane__filename">({fileName})</span>}
          </Button>
        </div>
        
        <div className="data-pane__header-right">
          <label className="data-pane__advanced-toggle">
            <input
              type="checkbox"
              checked={advancedMode}
              onChange={(e) => setAdvancedMode(e.target.checked)}
              className="data-pane__advanced-checkbox"
            />
            Advanced data mode
            <span 
              className="data-pane__info-icon"
              title="Advanced mode displays additional chart information and a more advanced graph&#10;(all data is always included in CSV download)"
            >
              ℹ️
            </span>
          </label>
        </div>
        
        {isExpanded && hasBeenOpened && (
          <ChartControls
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            selectedGroup={selectedGroup}
          />
        )}
      </div>

      {/* Collapsible content - only rendered after first open */}
      {isExpanded && hasBeenOpened && (
        <div id="data-pane-content" className="data-pane__content">
          {viewMode === 'table' ? (
            <TableView
              headers={mutableHeaders}
              rows={mutableRows}
              advancedMode={advancedMode}
            />
          ) : (
            <ChartContainer
              chartData={chartData}
              probabilityColumns={probabilityColumns}
              advancedMode={advancedMode}
            />
          )}
        </div>
      )}
    </div>
  );
});