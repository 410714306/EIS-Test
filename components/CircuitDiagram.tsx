import React from 'react';

const Resistor = ({ x, y, label }: { x: number, y: number, label: string }) => (
  <g transform={`translate(${x},${y})`}>
    <path d="M0,0 l2.5,-5 l5,10 l5,-10 l5,10 l5,-10 l5,10 l2.5,-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <text x="15" y="-15" textAnchor="middle" className="text-xs font-semibold fill-slate-700">{label}</text>
  </g>
);

const Inductor = ({ x, y, label }: { x: number, y: number, label: string }) => (
  <g transform={`translate(${x},${y})`}>
    <path d="M0,0 q7.5,-12 15,0 m-1.5,0 q7.5,-12 15,0 m-1.5,0 q7.5,-12 15,0" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <text x="21" y="-15" textAnchor="middle" className="text-xs font-semibold fill-slate-700">{label}</text>
  </g>
);

const CPE = ({ x, y, label }: { x: number, y: number, label: string }) => (
  <g transform={`translate(${x},${y})`}>
    {/* Capacitor plates */}
    <line x1="12" y1="-10" x2="12" y2="10" stroke="currentColor" strokeWidth="2" />
    <line x1="18" y1="-10" x2="18" y2="10" stroke="currentColor" strokeWidth="2" />
    {/* Wire leads */}
    <line x1="0" y1="0" x2="12" y2="0" stroke="currentColor" strokeWidth="2" />
    <line x1="18" y1="0" x2="30" y2="0" stroke="currentColor" strokeWidth="2" />
    <text x="15" y="-15" textAnchor="middle" className="text-xs font-semibold fill-slate-700">{label}</text>
  </g>
);

const CircuitDiagram: React.FC = () => {
  return (
    <div className="w-full overflow-x-auto bg-white rounded border border-slate-200 p-4 flex justify-center text-slate-800">
      <svg width="450" height="140" viewBox="0 0 450 140" className="max-w-full">
        <g transform="translate(20, 70)">
          {/* Main Line Start */}
          <line x1="0" y1="0" x2="20" y2="0" stroke="currentColor" strokeWidth="2" />
          
          {/* R0 (formerly Rs) */}
          <g transform="translate(20, 0)">
            <Resistor x={0} y={0} label="R0" />
          </g>
          
          <line x1="50" y1="0" x2="70" y2="0" stroke="currentColor" strokeWidth="2" />

          {/* L */}
          <g transform="translate(70, 0)">
            <Inductor x={0} y={0} label="L" />
          </g>

          <line x1="113" y1="0" x2="133" y2="0" stroke="currentColor" strokeWidth="2" />

          {/* Parallel Split */}
          <path d="M133,0 v-40 h20" stroke="currentColor" strokeWidth="2" fill="none" />
          <path d="M133,0 v40 h20" stroke="currentColor" strokeWidth="2" fill="none" />

          {/* Top Branch: Rct (Label R1 or Rct) */}
          <g transform="translate(153, -40)">
            <Resistor x={0} y={0} label="Rct" />
          </g>

          {/* Bottom Branch: CPE1 (Q1) */}
          <g transform="translate(153, 40)">
            <CPE x={0} y={0} label="Q1" />
          </g>

          {/* Parallel Join */}
          <path d="M183,-40 h20 v40" stroke="currentColor" strokeWidth="2" fill="none" />
          <path d="M183,40 h20 v-40" stroke="currentColor" strokeWidth="2" fill="none" />

          <line x1="203" y1="0" x2="233" y2="0" stroke="currentColor" strokeWidth="2" />

          {/* CPE2 (Q2) */}
          <g transform="translate(233, 0)">
            <CPE x={0} y={0} label="Q2" />
          </g>

          {/* End */}
          <line x1="263" y1="0" x2="283" y2="0" stroke="currentColor" strokeWidth="2" />
          
          {/* Terminals */}
          <circle cx="0" cy="0" r="2" fill="currentColor" />
          <circle cx="283" cy="0" r="2" fill="currentColor" />
        </g>
      </svg>
    </div>
  );
};

export default CircuitDiagram;