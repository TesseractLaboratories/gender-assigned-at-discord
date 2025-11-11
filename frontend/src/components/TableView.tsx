import React from 'react';
import { formatCellValue, getCellAlignmentClass } from '../utils/chartUtils';

interface TableViewProps {
  headers: string[];
  rows: string[][];
  advancedMode: boolean;
}

export const TableView: React.FC<TableViewProps> = React.memo(({
  headers,
  rows,
  advancedMode
}) => {
  if (headers.length === 0) {
    return <div className="data-pane__empty">No data available</div>;
  }

  // Filter headers and corresponding column data based on advanced mode
  const shouldShowColumn = (header: string): boolean => {
    if (advancedMode) {
      return true; // Show all columns in advanced mode
    }
    // Hide user_id and model_version in simple mode
    return header !== 'user_id' && header !== 'model_version';
  };

  const filteredHeaders = headers.filter(shouldShowColumn);
  const headerIndexMap = headers.map((header, index) => ({ header, originalIndex: index }))
                                .filter(({ header }) => shouldShowColumn(header));

  return (
    <div className="data-pane__table-container">
      <div className="data-pane__table-info">
        <span>{rows.length} records</span>
        <span>{filteredHeaders.length} columns{!advancedMode ? ' (user_id, model_version hidden)' : ''}</span>
        <span style={{ fontStyle: 'italic', color: 'var(--color-primary-light)' }}>
          📅 All dates shown at midnight UTC
        </span>
      </div>
      <div className="data-pane__table-scroll">
        <table className="data-pane__table">
          <thead>
            <tr>
              {filteredHeaders.map((header, index) => (
                <th key={index} className="data-pane__table-header">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="data-pane__row">
                {headerIndexMap.map(({ header, originalIndex }, cellIndex) => {
                  const cell = row[originalIndex];
                  const alignmentClass = getCellAlignmentClass(header);
                  const cellClass = `data-pane__cell ${alignmentClass}`.trim();
                  
                  return (
                    <td key={cellIndex} className={cellClass}>
                      {formatCellValue(cell, header)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});