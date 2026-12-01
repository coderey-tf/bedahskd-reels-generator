import React from 'react';
import {brandColors, radii} from '../systems/brand/tokens';

export const ComparisonVisualizer: React.FC<{leftTitle: string; leftItems: string[]; rightTitle: string; rightItems: string[]}> = ({leftTitle, leftItems, rightTitle, rightItems}) => (
  <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18}}>
    {[{title: leftTitle, items: leftItems, accent: brandColors.blue}, {title: rightTitle, items: rightItems, accent: brandColors.turquoise}].map((column) => <div key={column.title} style={{padding: 24, borderRadius: radii.lg, background: 'rgba(255,255,255,.07)', borderTop: `6px solid ${column.accent}`}}><div style={{fontSize: 32, fontWeight: 900, marginBottom: 20}}>{column.title}</div>{column.items.map((item) => <div key={item} style={{fontSize: 26, lineHeight: 1.3, marginBottom: 14}}>• {item}</div>)}</div>)}
  </div>
);
