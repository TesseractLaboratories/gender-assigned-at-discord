import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  ComposedChart, 
  Area, 
  Line 
} from 'recharts';
import type { ChartDataPoint } from '../hooks/useChartData';
import {
  CHART_COLORS,
  generateColor,
  CHART_MARGINS,
  CHART_DIMENSIONS,
  TOOLTIP_STYLE,
  LEGEND_STYLE,
  AXIS_CONFIG,
  formatColumnName,
  formatTooltipValue,
  formatTooltipLabel,
  formatPercentageTick
} from '../utils/chartUtils';

interface ChartContainerProps {
  chartData: ChartDataPoint[];
  probabilityColumns: string[];
  advancedMode: boolean;
  selectedGroup: string;
}

export const ChartContainer: React.FC<ChartContainerProps> = React.memo(({
  chartData,
  probabilityColumns,
  advancedMode,
  selectedGroup
}) => {
  if (chartData.length === 0) {
    return (
      <div className="data-pane__chart-container">
        <div className="data-pane__chart-placeholder">
          📊 No data available for chart visualization
        </div>
      </div>
    );
  }

  const chartInfo = (
    <div className="data-pane__chart-info">
      <span>{chartData.length} data points</span>
      <span>
        {advancedMode 
          ? 'Advanced stacked area chart with prediction confidence overlay'
          : 'Simple stacked bar chart - Probability distribution over time'
        }
      </span>
    </div>
  );

  // Advanced stacked area chart with overlay lines
  if (advancedMode) {
    return (
      <div className="data-pane__chart-container">
        {chartInfo}
        <div style={{ width: CHART_DIMENSIONS.width, height: `${CHART_DIMENSIONS.height}px` }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={CHART_MARGINS}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                angle={AXIS_CONFIG.tickAngle}
                textAnchor="end"
                height={AXIS_CONFIG.height}
                tick={{ fontSize: AXIS_CONFIG.fontSize }}
              />
              <YAxis 
                yAxisId="percentage"
                domain={[0, 100]}
                type="number"
                tick={{ fontSize: AXIS_CONFIG.fontSize }}
                label={{ value: 'Probability (%)', angle: -90, position: 'insideLeft' }}
                tickFormatter={formatPercentageTick}
                ticks={AXIS_CONFIG.percentageTicks}
              />
              <YAxis 
                yAxisId="prediction"
                orientation="right"
                domain={[0, probabilityColumns.length - 1]}
                type="number"
                tick={{ fontSize: AXIS_CONFIG.fontSize }}
                label={{ value: 'Prediction', angle: 90, position: 'insideRight' }}
                tickFormatter={(value) => {
                  const index = Math.round(value);
                  return probabilityColumns[index] ? formatColumnName(probabilityColumns[index]) : '';
                }}
                ticks={probabilityColumns.map((_, index) => index)}
              />
              <Tooltip 
                formatter={(value: number, name: string) => {
                  if (name === 'Predicted Category') {
                    // Get the category name from the probabilityColumns array using the index
                    const index = Math.round(value);
                    const categoryName = probabilityColumns[index] || 'Unknown';
                    return [formatColumnName(categoryName), 'Predicted Category'];
                  }
                  return formatTooltipValue(value, name);
                }}
                labelFormatter={formatTooltipLabel}
                contentStyle={TOOLTIP_STYLE}
              />
              <Legend wrapperStyle={LEGEND_STYLE} />
              
              {/* Stacked area charts for probability distributions */}
              {probabilityColumns.map((column, index) => (
                <Area
                  key={column}
                  yAxisId="percentage"
                  type="monotone"
                  dataKey={column}
                  stackId="probability"
                  fill={CHART_COLORS[column as keyof typeof CHART_COLORS] || generateColor(index)}
                  fillOpacity={0.7}
                  stroke={CHART_COLORS[column as keyof typeof CHART_COLORS] || generateColor(index)}
                  strokeWidth={1}
                  name={formatColumnName(column)}
                />
              ))}
              
              {/* Prediction confidence overlay line */}
              <Line
                yAxisId="percentage"
                type="monotone"
                dataKey="prediction_confidence"
                stroke={CHART_COLORS.prediction_confidence}
                strokeWidth={3}
                strokeDasharray="5 5"
                dot={{ fill: CHART_COLORS.prediction_confidence, stroke: CHART_COLORS.prediction_confidence, strokeWidth: 2, r: 4 }}
                name="Prediction Confidence"
              />
              
              {/* Prediction step line overlay */}
              <Line
                yAxisId="prediction"
                type="step"
                dataKey="prediction_step_position"
                stroke={CHART_COLORS.prediction_line}
                strokeWidth={2}
                dot={false}
                name="Predicted Category"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  // Simple stacked bar chart
  return (
    <div className="data-pane__chart-container">
      {chartInfo}
      <div style={{ width: CHART_DIMENSIONS.width, height: `${CHART_DIMENSIONS.height}px` }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={CHART_MARGINS}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis 
              dataKey="date" 
              angle={AXIS_CONFIG.tickAngle}
              textAnchor="end"
              height={AXIS_CONFIG.height}
              tick={{ fontSize: AXIS_CONFIG.fontSize }}
            />
            <YAxis 
              domain={[0, 100]}
              type="number"
              tick={{ fontSize: AXIS_CONFIG.fontSize }}
              label={{ value: 'Probability (%)', angle: -90, position: 'insideLeft' }}
              tickFormatter={formatPercentageTick}
              ticks={AXIS_CONFIG.percentageTicks}
            />
            <Tooltip 
              formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
              labelFormatter={formatTooltipLabel}
              contentStyle={TOOLTIP_STYLE}
            />
            <Legend wrapperStyle={LEGEND_STYLE} />
            
            {/* Render stacked bars for each probability column */}
            {probabilityColumns.map((column, index) => (
              <Bar
                key={column}
                dataKey={column}
                stackId="probability"
                fill={CHART_COLORS[column as keyof typeof CHART_COLORS] || generateColor(index)}
                name={formatColumnName(column)}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});