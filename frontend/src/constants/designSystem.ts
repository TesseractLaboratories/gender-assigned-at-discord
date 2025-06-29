// Centralized Design System
// Consolidates all styling constants, spacing, typography, and theme values
// Replaces scattered constants across theme.ts, chartUtils.ts, and CSS files

// =============================================================================
// CORE DESIGN TOKENS
// =============================================================================

export const DESIGN_SYSTEM = {
  // Color Palette - Single source of truth for all colors
  colors: {
    // Brand Colors
    brand: {
      navy: '#000050',        // Tesseract logo blue - deep navy accent
      primary: '#2c3e50',     // Dark blue-gray for backgrounds
      primaryMedium: '#34495e', // Medium blue-gray for interactive elements
      primaryLight: '#7f8c8d'   // Light blue-gray for borders and subtle text
    },
    
    // Semantic Colors
    semantic: {
      success: '#28a745',
      error: '#dc3545',
      warning: '#ffc107',
      info: '#17a2b8',
      white: '#ffffff',
      lightGray: '#f8f9fa',
      mediumGray: '#bdc3c7',
      darkGray: '#666666'
    },
    
    // Alert Colors (specific variants)
    alert: {
      errorBg: '#f8d7da',
      errorBorder: '#f5c6cb',
      errorText: '#721c24',
      successBg: '#d4edda',
      successBorder: '#c3e6cb',
      successText: '#155724',
      infoBg: '#d1ecf1',
      infoBorder: '#bee5eb',
      infoText: '#0c5460',
      warningBg: '#fff3cd',
      warningBorder: '#ffeaa7',
      warningText: '#856404'
    },
    
    // Chart Colors
    chart: {
      male: '#4CAF50',           // Green
      female: '#F44336',         // Red  
      nonBinaryGenderExpansive: '#2196F3',  // Blue
      predictionConfidence: '#666666',
      predictionLine: '#000000',
      // Button colors for consistency
      buttonPrimary: '#3498db',
      buttonPrimaryHover: '#2980b9',
      buttonSecondary: '#95a5a6',
      buttonSecondaryHover: '#7f8c8d',
      buttonSuccess: '#27ae60',
      buttonSuccessHover: '#229954',
      buttonDanger: '#e74c3c',
      buttonDangerHover: '#c0392b',
      buttonDisabled: '#bdc3c7',
      buttonDisabledText: '#7f8c8d'
    },
    
    // Data Pane Colors
    dataPane: {
      background: '#e8eaed',
      headerBg: '#e8eaed',
      rowEven: '#f1f3f4',
      rowOdd: '#ffffff',
      rowHover: '#dadce0',
      tableHeader: '#7f8c8d', // Uses primaryLight
      tableBorder: '#bdc3c7', // Uses mediumGray
      cellText: '#2c3e50'     // Uses primary
    }
  },
  
  // Spacing Scale - Consistent spacing throughout the app
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    xxl: '24px',
    xxxl: '32px',
    xxxxl: '40px',
    xxxxxl: '48px'
  },
  
  // Typography Scale
  typography: {
    fontFamily: {
      base: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
      mono: '"Monaco", "Menlo", "Ubuntu Mono", monospace'
    },
    fontSize: {
      xs: '12px',
      sm: '14px',
      md: '16px',
      lg: '18px',
      xl: '24px',
      xxl: '32px',
      xxxl: '40px'
    },
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700
    },
    lineHeight: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.6
    }
  },
  
  // Border Radius Scale
  borderRadius: {
    sm: '4px',
    md: '6px',
    lg: '8px'
  },
  
  // Shadow System
  shadows: {
    sm: '0 1px 3px rgba(0, 0, 0, 0.12)',
    md: '0 2px 8px rgba(0, 0, 0, 0.15)',
    lg: '0 4px 16px rgba(0, 0, 0, 0.2)'
  },
  
  // Z-Index Scale
  zIndex: {
    dropdown: 100,
    modal: 500,
    overlay: 1000,
    tooltip: 1500
  },
  
  // Layout Constants
  layout: {
    maxWidth: '800px',
    expandedMaxWidth: '1200px',
    mobileBreakpoint: '768px'
  }
} as const;

// =============================================================================
// COMPONENT-SPECIFIC CONSTANTS
// =============================================================================

// Button System
export const BUTTON_STYLES = {
  variants: {
    primary: {
      backgroundColor: DESIGN_SYSTEM.colors.chart.buttonPrimary,
      color: DESIGN_SYSTEM.colors.semantic.white,
      hoverColor: DESIGN_SYSTEM.colors.chart.buttonPrimaryHover
    },
    secondary: {
      backgroundColor: DESIGN_SYSTEM.colors.chart.buttonSecondary,
      color: DESIGN_SYSTEM.colors.semantic.white,
      hoverColor: DESIGN_SYSTEM.colors.chart.buttonSecondaryHover
    },
    success: {
      backgroundColor: DESIGN_SYSTEM.colors.chart.buttonSuccess,
      color: DESIGN_SYSTEM.colors.semantic.white,
      hoverColor: DESIGN_SYSTEM.colors.chart.buttonSuccessHover
    },
    danger: {
      backgroundColor: DESIGN_SYSTEM.colors.chart.buttonDanger,
      color: DESIGN_SYSTEM.colors.semantic.white,
      hoverColor: DESIGN_SYSTEM.colors.chart.buttonDangerHover
    }
  },
  sizes: {
    small: {
      padding: `${DESIGN_SYSTEM.spacing.sm} ${DESIGN_SYSTEM.spacing.lg}`,
      fontSize: DESIGN_SYSTEM.typography.fontSize.sm
    },
    medium: {
      padding: `${DESIGN_SYSTEM.spacing.md} ${DESIGN_SYSTEM.spacing.xxl}`,
      fontSize: DESIGN_SYSTEM.typography.fontSize.md
    },
    large: {
      padding: `${DESIGN_SYSTEM.spacing.lg} ${DESIGN_SYSTEM.spacing.xxxl}`,
      fontSize: DESIGN_SYSTEM.typography.fontSize.lg
    }
  }
} as const;

// Chart System - Unified with main design system
export const CHART_CONFIG = {
  colors: {
    male: DESIGN_SYSTEM.colors.chart.male,
    female: DESIGN_SYSTEM.colors.chart.female,
    nonBinaryGenderExpansive: DESIGN_SYSTEM.colors.chart.nonBinaryGenderExpansive,
    predictionConfidence: DESIGN_SYSTEM.colors.chart.predictionConfidence,
    predictionLine: DESIGN_SYSTEM.colors.chart.predictionLine
  },
  
  dimensions: {
    height: 400,
    width: '100%'
  },
  
  margins: {
    top: 20,
    right: 30,
    left: 20,
    bottom: 60
  },
  
  tooltip: {
    backgroundColor: DESIGN_SYSTEM.colors.dataPane.background,
    border: `1px solid ${DESIGN_SYSTEM.colors.brand.primaryLight}`,
    borderRadius: DESIGN_SYSTEM.borderRadius.md
  },
  
  legend: {
    textShadow: '0 1px 2px rgba(0, 0, 0, 0.4)',
    fontWeight: DESIGN_SYSTEM.typography.fontWeight.medium
  },
  
  axis: {
    fontSize: parseInt(DESIGN_SYSTEM.typography.fontSize.xs),
    tickAngle: -45,
    height: 80,
    percentageTicks: [0, 20, 40, 60, 80, 100]
  }
} as const;

// Alert System
export const ALERT_STYLES = {
  error: {
    backgroundColor: DESIGN_SYSTEM.colors.alert.errorBg,
    color: DESIGN_SYSTEM.colors.alert.errorText,
    borderColor: DESIGN_SYSTEM.colors.alert.errorBorder
  },
  success: {
    backgroundColor: DESIGN_SYSTEM.colors.alert.successBg,
    color: DESIGN_SYSTEM.colors.alert.successText,
    borderColor: DESIGN_SYSTEM.colors.alert.successBorder
  },
  info: {
    backgroundColor: DESIGN_SYSTEM.colors.alert.infoBg,
    color: DESIGN_SYSTEM.colors.alert.infoText,
    borderColor: DESIGN_SYSTEM.colors.alert.infoBorder
  },
  warning: {
    backgroundColor: DESIGN_SYSTEM.colors.alert.warningBg,
    color: DESIGN_SYSTEM.colors.alert.warningText,
    borderColor: DESIGN_SYSTEM.colors.alert.warningBorder
  }
} as const;

// Data Pane System
export const DATA_PANE_STYLES = {
  colors: {
    background: DESIGN_SYSTEM.colors.dataPane.background,
    headerBg: DESIGN_SYSTEM.colors.dataPane.headerBg,
    rowEven: DESIGN_SYSTEM.colors.dataPane.rowEven,
    rowOdd: DESIGN_SYSTEM.colors.dataPane.rowOdd,
    rowHover: DESIGN_SYSTEM.colors.dataPane.rowHover,
    tableHeader: DESIGN_SYSTEM.colors.dataPane.tableHeader,
    tableBorder: DESIGN_SYSTEM.colors.dataPane.tableBorder,
    cellText: DESIGN_SYSTEM.colors.dataPane.cellText
  },
  layout: {
    expandedWidth: 'calc(100vw - 40px)',
    expandedMaxWidth: DESIGN_SYSTEM.layout.expandedMaxWidth,
    mobileWidth: 'calc(100vw - 20px)',
    maxTableHeight: '400px',
    mobileMaxTableHeight: '250px'
  }
} as const;

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

// Generate HSL color for unknown categories (from chartUtils)
export const generateColor = (index: number): string => {
  return `hsl(${index * 137.5}, 70%, 50%)`;
};

// Get responsive breakpoint
export const isSmallScreen = (): boolean => {
  return window.innerWidth <= parseInt(DESIGN_SYSTEM.layout.mobileBreakpoint);
};

// CSS Custom Property Generator
export const generateCSSVariables = (): Record<string, string> => {
  return {
    '--color-brand-navy': DESIGN_SYSTEM.colors.brand.navy,
    '--color-primary-dark': DESIGN_SYSTEM.colors.brand.primary,
    '--color-primary-medium': DESIGN_SYSTEM.colors.brand.primaryMedium,
    '--color-primary-light': DESIGN_SYSTEM.colors.brand.primaryLight,
    '--color-success': DESIGN_SYSTEM.colors.semantic.success,
    '--color-error': DESIGN_SYSTEM.colors.semantic.error,
    '--color-white': DESIGN_SYSTEM.colors.semantic.white,
    '--color-light-gray': DESIGN_SYSTEM.colors.semantic.lightGray,
    '--color-medium-gray': DESIGN_SYSTEM.colors.semantic.mediumGray,
    '--color-dark-gray': DESIGN_SYSTEM.colors.semantic.darkGray,
    
    '--spacing-xs': DESIGN_SYSTEM.spacing.xs,
    '--spacing-sm': DESIGN_SYSTEM.spacing.sm,
    '--spacing-md': DESIGN_SYSTEM.spacing.md,
    '--spacing-lg': DESIGN_SYSTEM.spacing.lg,
    '--spacing-xl': DESIGN_SYSTEM.spacing.xl,
    '--spacing-xxl': DESIGN_SYSTEM.spacing.xxl,
    
    '--font-size-xs': DESIGN_SYSTEM.typography.fontSize.xs,
    '--font-size-sm': DESIGN_SYSTEM.typography.fontSize.sm,
    '--font-size-md': DESIGN_SYSTEM.typography.fontSize.md,
    '--font-size-lg': DESIGN_SYSTEM.typography.fontSize.lg,
    
    '--border-radius-sm': DESIGN_SYSTEM.borderRadius.sm,
    '--border-radius-md': DESIGN_SYSTEM.borderRadius.md,
    '--border-radius-lg': DESIGN_SYSTEM.borderRadius.lg,
    
    '--shadow-sm': DESIGN_SYSTEM.shadows.sm,
    '--shadow-md': DESIGN_SYSTEM.shadows.md,
    '--shadow-lg': DESIGN_SYSTEM.shadows.lg
  };
};

// Export legacy constants for backward compatibility during migration
export const LEGACY_THEME = DESIGN_SYSTEM;
export const LEGACY_CHART_COLORS = CHART_CONFIG.colors;
export const LEGACY_CHART_DIMENSIONS = CHART_CONFIG.dimensions;