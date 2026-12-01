import React from 'react';
import {brandColors, radii} from '../systems/brand/tokens';

export const TableVisualizer: React.FC<{headers: string[]; rows: string[][]}> = ({headers, rows}) => (
  <div style={{overflow: 'hidden', borderRadius: radii.md, border: '1px solid rgba(255,255,255,.2)'}}>
    <div style={{display: 'grid', gridTemplateColumns: `repeat(${headers.length}, 1fr)`, background: 'rgba(35,205,194,.18)'}}>{headers.map((header) => <div key={header} style={{padding: 18, fontSize: 25, fontWeight: 900, color: brandColors.turquoise}}>{header}</div>)}</div>
    {rows.map((row, index) => <div key={index} style={{display: 'grid', gridTemplateColumns: `repeat(${headers.length}, 1fr)`, background: index % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.075)'}}>{row.map((cell, cellIndex) => <div key={`${index}-${cellIndex}`} style={{padding: 18, fontSize: 25, borderTop: '1px solid rgba(255,255,255,.1)'}}>{cell}</div>)}</div>)}
  </div>
);
