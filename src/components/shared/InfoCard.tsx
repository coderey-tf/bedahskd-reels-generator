import React from 'react';
import {brandColors, radii} from '../../systems/brand/tokens';

export const InfoCard: React.FC<React.PropsWithChildren<{accent?: string; style?: React.CSSProperties}>> = ({children, accent = brandColors.turquoise, style}) => (
  <div style={{background: brandColors.panel, border: `1px solid ${brandColors.panelBorder}`, borderLeft: `7px solid ${accent}`, borderRadius: radii.lg, padding: 30, boxShadow: '0 18px 55px rgba(0,0,0,.18)', ...style}}>
    {children}
  </div>
);
