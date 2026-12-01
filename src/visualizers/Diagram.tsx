import React from 'react';
import {brandColors, radii} from '../systems/brand/tokens';

export const Diagram: React.FC<{nodes: string[]; caption?: string}> = ({nodes, caption}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
    {nodes.map((node, index) => <React.Fragment key={`${node}-${index}`}>
      <div style={{minWidth: 420, padding: '22px 30px', borderRadius: radii.md, textAlign: 'center', background: 'rgba(255,255,255,.08)', border: `2px solid ${index === 0 ? brandColors.blue : brandColors.turquoise}`, fontSize: 30, fontWeight: 800}}>{node}</div>
      {index < nodes.length - 1 ? <div style={{fontSize: 34, color: brandColors.gold}}>↓</div> : null}
    </React.Fragment>)}
    {caption ? <div style={{fontSize: 25, color: brandColors.muted}}>{caption}</div> : null}
  </div>
);
