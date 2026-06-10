---
name: Kinetic Precision
colors:
  surface: '#fcf8fa'
  surface-dim: '#dcd9db'
  surface-bright: '#fcf8fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f5'
  surface-container: '#f0edef'
  surface-container-high: '#eae7e9'
  surface-container-highest: '#e4e2e4'
  on-surface: '#1b1b1d'
  on-surface-variant: '#45464d'
  inverse-surface: '#303032'
  inverse-on-surface: '#f3f0f2'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#505f76'
  on-secondary: '#ffffff'
  secondary-container: '#d0e1fb'
  on-secondary-container: '#54647a'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#271901'
  on-tertiary-container: '#98805d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#d3e4fe'
  secondary-fixed-dim: '#b7c8e1'
  on-secondary-fixed: '#0b1c30'
  on-secondary-fixed-variant: '#38485d'
  tertiary-fixed: '#fcdeb5'
  tertiary-fixed-dim: '#dec29a'
  on-tertiary-fixed: '#271901'
  on-tertiary-fixed-variant: '#574425'
  background: '#fcf8fa'
  on-background: '#1b1b1d'
  surface-variant: '#e4e2e4'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  data-mono:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  container-margin: 24px
  gutter: 16px
  card-padding: 20px
  sidebar-width: 260px
---

## Brand & Style
The design system is engineered for high-velocity logistics intelligence. It prioritizes clarity, reliability, and precision, reflecting the operational demands of last-mile delivery. The visual narrative balances **Corporate Modernism** with **Functional Minimalism**, ensuring that complex data remains actionable.

The aesthetic is inspired by leading freight and supply chain platforms, utilizing high-density layouts, clear information architecture, and a focused color palette. The UI should evoke a sense of "controlled movement"—calm under pressure, yet technologically advanced and trustworthy.

## Colors
This design system employs a structured, high-contrast palette designed for long-duration professional use.

- **Primary (Deep Navy):** Reserved for core navigational structures like sidebars and primary headers to provide a grounding architectural frame.
- **Secondary (Slate):** Used for iconography, borders, and metadata to maintain hierarchy without visual clutter.
- **Neutral (Slate/White):** Backgrounds use a very light slate tint to reduce eye strain, while cards remain pure white for maximum "pop" and separation.
- **Semantic Accents:** Colors are functional. Emerald signals "Optimized" or "Delivered," Amber signals "At Risk" or "Delayed," and Rose signals "Critical" or "Failed."

## Typography
**Inter** is the foundation of this system, chosen for its exceptional legibility in data-dense environments. 

The system utilizes **tabular figures** (`tnum`) for all numerical data in tables and KPI cards to ensure alignment during real-time updates. Typography is scaled to support "information density"—labels are kept small and uppercase to act as clear anchors for data points, while body text maintains a comfortable 14px standard for readability in complex logistics workflows.

## Layout & Spacing
The system follows a **Fixed-Fluid hybrid grid**. The primary navigation sidebar is fixed, while the main content area utilizes a 12-column fluid grid system.

- **Grid:** 12 columns with 16px (gutter-md) gutters.
- **Rhythm:** An 8px base grid is used for component sizing, with 4px increments for tight internal spacing (like icon-to-text ratios).
- **Density:** High-density layouts are preferred for data tables and map overlays. Use `8px` spacing between related items and `24px` between unrelated sections.
- **Breakpoints:**
  - **Desktop (1440px+):** Full visibility of sidebar and map/table split views.
  - **Tablet (768px - 1024px):** Sidebar collapses to an icon-only rail.
  - **Mobile:** Single column stack with a bottom navigation bar for quick status checks.

## Elevation & Depth
This design system avoids heavy shadows, instead utilizing **Tonal Layering** and **Micro-Shadows** to indicate depth.

- **Level 0 (Background):** Slate-50 (#F8FAFC) background.
- **Level 1 (Cards/Tables):** Pure White surface with a 1px border in Slate-200 and a subtle "ambient" shadow (0px 1px 3px rgba(15, 23, 42, 0.08)).
- **Level 2 (Dropdowns/Modals):** Floating elements use a more pronounced shadow (0px 10px 15px -3px rgba(15, 23, 42, 0.12)) to indicate clear separation from the data grid.
- **Interactive:** Hover states on rows or cards should transition the background color to Slate-50 rather than increasing shadow depth, maintaining a flat, professional feel.

## Shapes
Shapes are disciplined and "Soft-Square." 

A `4px` radius (roundedness: 1) is used for standard components like input fields, small buttons, and badges. `8px` is used for primary cards. This slight rounding provides a modern touch without sacrificing the professional, "engineered" look that 0px or pill-shapes might undermine. 

- **Checkboxes:** 2px corner radius.
- **Status Badges:** 4px (Soft) radius to maintain a professional label look.

## Components
- **Buttons:** Primary buttons use Deep Navy with white text. Success actions use Emerald. Avoid gradients. Use "ghost" styles (Slate border) for secondary actions.
- **KPI Cards:** Large Display-sized numbers with a top-aligned label. Include a small sparkline or percentage-change indicator in the bottom right corner.
- **Data Tables:** Use a "zebra-stripeless" approach. Distinguish rows with 1px Slate-100 bottom borders. Use `body-sm` for the density and `data-mono` for tracking numbers and timestamps.
- **Status Badges:** Subtle background tints (e.g., 10% opacity Emerald) with high-contrast text for high legibility.
- **Shipment Tracking:** Vertical stepper component using solid 2px lines. Completed steps use Emerald; upcoming steps use Slate-300.
- **Input Fields:** 1px Slate-300 border, 4px radius. Focus state uses a 2px Emerald ring with 0px offset to indicate "active" optimization.