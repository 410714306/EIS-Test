import React from 'react';
import { 
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Line, ComposedChart, Legend 
} from 'recharts';
import { EISDataPoint } from '../types';

interface ChartsProps {
  data: EISDataPoint[];
}

// Custom tooltip to handle scientific notation if needed
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-2 border border-slate-200 shadow-md rounded text-xs">
        {payload.map((p: any, idx: number) => (
          <p key={idx} style={{ color: p.color }}>
            {p.name}: {typeof p.value === 'number' ? p.value.toExponential(3) : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const NyquistPlot: React.FC<ChartsProps> = ({ data }) => {
  // We need to invert ZImag for the plot: typically -Im(Z) vs Re(Z)
  const plotData = data.map(d => ({
    ...d,
    negZImag: -d.zImag,
    negZImagFit: d.zImagFit !== undefined ? -d.zImagFit : undefined
  }));

  // Calculate simple domain for aspect ratio consideration if needed, 
  // but Recharts 'auto' usually works fine for scatter.

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
      <h3 className="text-sm font-bold text-slate-700 mb-4 text-center">Nyquist Plot (-Z'' vs Z')</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              type="number" 
              dataKey="zReal" 
              name="Z' (Ω)" 
              domain={[0, 'auto']} 
              label={{ value: "Z' (Ohm)", position: 'bottom', offset: 0 }}
            />
            <YAxis 
              type="number" 
              dataKey="negZImag" 
              name="-Z'' (Ω)" 
              label={{ value: "-Z'' (Ohm)", angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36}/>
            {/* Experimental Data: Black Dots */}
            <Scatter name="Experimental" data={plotData} fill="#000000" line={false} shape="circle" />
            {/* Fit Data: Red Line */}
            {plotData[0]?.zRealFit !== undefined && (
              <Scatter name="Fit Model" data={plotData} fill="none" line={{ stroke: '#ef4444', strokeWidth: 2.5 }} shape={() => <g></g>} />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const BodeModPlot: React.FC<ChartsProps> = ({ data }) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
      <h3 className="text-sm font-bold text-slate-700 mb-4 text-center">Bode Modulus (|Z| vs Freq)</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="freq" 
              scale="log" 
              domain={['auto', 'auto']} 
              type="number" 
              tickFormatter={(val) => val.toExponential(0)}
              label={{ value: "Freq (Hz)", position: 'bottom', offset: 0 }}
            />
            <YAxis 
              scale="log" 
              domain={['auto', 'auto']}
              label={{ value: "|Z| (Ohm)", angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36}/>
            {/* Experimental Data: Black Dots */}
            <Scatter name="Exp |Z|" dataKey="zMag" fill="#000000" shape="circle" />
            {/* Fit Data: Red Line */}
            {data[0]?.zMagFit !== undefined && (
               <Line name="Fit |Z|" dataKey="zMagFit" stroke="#ef4444" dot={false} strokeWidth={2.5} />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const BodePhasePlot: React.FC<ChartsProps> = ({ data }) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
      <h3 className="text-sm font-bold text-slate-700 mb-4 text-center">Bode Phase (θ vs Freq)</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="freq" 
              scale="log" 
              domain={['auto', 'auto']} 
              type="number"
              tickFormatter={(val) => val.toExponential(0)}
              label={{ value: "Freq (Hz)", position: 'bottom', offset: 0 }}
            />
            <YAxis 
              label={{ value: "Phase (°)", angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36}/>
            {/* Experimental Data: Black Dots */}
            <Scatter name="Exp Phase" dataKey="phase" fill="#000000" shape="circle" />
            {/* Fit Data: Red Line */}
            {data[0]?.phaseFit !== undefined && (
               <Line name="Fit Phase" dataKey="phaseFit" stroke="#ef4444" dot={false} strokeWidth={2.5} />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const ResidualsPlot: React.FC<ChartsProps> = ({ data }) => {
  if (data[0]?.zRealFit === undefined) return null;

  const resData = data.map(d => ({
    freq: d.freq,
    resReal: (d.zRealFit! - d.zReal),
    resImag: (d.zImagFit! - d.zImag)
  }));

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 col-span-2">
      <h3 className="text-sm font-bold text-slate-700 mb-4 text-center">Residuals (Fit - Exp)</h3>
      <div className="h-48 w-full">
        <ResponsiveContainer>
          <ComposedChart data={resData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="freq" 
              scale="log" 
              domain={['auto', 'auto']} 
              type="number" 
              tickFormatter={(val) => val.toExponential(0)}
            />
            <YAxis label={{ value: "ΔZ (Ω)", angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="resReal" stroke="#10b981" dot={false} name="Real Residual" strokeWidth={1.5} />
            <Line type="monotone" dataKey="resImag" stroke="#f59e0b" dot={false} name="Imag Residual" strokeWidth={1.5} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};