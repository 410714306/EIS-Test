import React, { useState, useEffect } from 'react';
import { CircuitModelParams, MonteCarloStats } from '../types';
import { MODELS } from '../utils/modelDefs';
import CircuitDiagram from './CircuitDiagram';

interface ControlPanelProps {
  initialParams: CircuitModelParams;
  selectedModelId: string;
  onModelChange: (modelId: string) => void;
  onFit: (params: CircuitModelParams) => void;
  isFitting: boolean;
  progress: number;
  // MC Analysis props
  onRunMCAnalysis?: (iters: number, noise: number) => void;
  isMCAnalysisRunning?: boolean;
  mcAnalysisResults?: MonteCarloStats[];
}

const ControlPanel: React.FC<ControlPanelProps> = ({ 
  initialParams, 
  selectedModelId,
  onModelChange,
  onFit, 
  isFitting, 
  progress,
  onRunMCAnalysis,
  isMCAnalysisRunning = false,
  mcAnalysisResults
}) => {
  const [params, setParams] = useState<CircuitModelParams>({});
  const [mcIters, setMcIters] = useState(20);
  const [mcNoise, setMcNoise] = useState(1.0); // Percent

  useEffect(() => {
    const def = MODELS[selectedModelId];
    if (def) {
      setParams(def.defaultValues);
    }
  }, [selectedModelId]);

  useEffect(() => {
    if (initialParams && Object.keys(initialParams).length > 0) {
      setParams(initialParams);
    }
  }, [initialParams]);

  const handleChange = (key: string, value: string) => {
    setParams(prev => ({
      ...prev,
      [key]: parseFloat(value) || 0
    }));
  };

  const currentModel = MODELS[selectedModelId];
  if (!currentModel) return <div>Invalid Model</div>;

  const ParamInput = ({ label, field }: { label: string, field: string }) => {
    let step = "1";
    if (label.includes("L") || label.includes("Q") || label.includes("C") || label.includes("tau") || label.includes("Y0")) step = "1e-6";
    if (label.includes("alpha")) step = "0.01";

    return (
      <div className="flex flex-col">
        <label className="text-xs font-semibold text-slate-500 mb-1">{label}</label>
        <input 
          type="number" 
          step={step}
          value={params[field] || 0} 
          onChange={(e) => handleChange(field, e.target.value)}
          className="px-2 py-1 text-sm border rounded bg-white focus:ring-2 focus:ring-science-500 outline-none"
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Model Selection & Topology */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Model Selection</h2>
        
        <div className="mb-4">
          <select 
            className="w-full p-2 border border-slate-300 rounded text-sm bg-white focus:ring-2 focus:ring-science-500 outline-none"
            value={selectedModelId}
            onChange={(e) => onModelChange(e.target.value)}
          >
             {Object.values(MODELS).map(m => (
               <option key={m.id} value={m.id}>{m.name}</option>
             ))}
          </select>
        </div>

        <div className="border border-slate-200 rounded p-1 bg-slate-50">
          <div className="text-xs font-bold text-slate-400 uppercase mb-2 px-2 pt-2">Topology Preview</div>
          {selectedModelId === 'model1' ? (
             <CircuitDiagram />
          ) : (
             <div className="h-32 flex items-center justify-center text-slate-400 text-xs text-center p-4">
               Visual diagram not available for {currentModel.name}. <br/>
               Description: {currentModel.description}
             </div>
          )}
        </div>
      </div>

      {/* Parameters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-slate-800">Parameters</h2>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {currentModel.params.map((key) => (
             <ParamInput key={key} label={key} field={key} />
          ))}
        </div>

        <div className="space-y-3">
          <button 
            onClick={() => onFit(params)}
            disabled={isFitting || isMCAnalysisRunning}
            className={`w-full py-2 px-4 rounded font-semibold text-white transition-all
              ${(isFitting || isMCAnalysisRunning) ? 'bg-slate-400 cursor-not-allowed' : 'bg-science-600 hover:bg-science-700 shadow-md hover:shadow-lg'}
            `}
          >
            {isFitting ? 'Fitting (MCMC)...' : 'Run MCMC Fit'}
          </button>
          
          {isFitting && (
            <div className="w-full bg-slate-200 rounded-full h-2.5">
              <div className="bg-science-500 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
            </div>
          )}
        </div>
        
        {/* Monte Carlo Analysis Section */}
        {onRunMCAnalysis && (
          <div className="mt-8 pt-6 border-t border-slate-200">
             <h3 className="text-sm font-bold text-slate-700 mb-4 uppercase">Monte Carlo Analysis</h3>
             
             <div className="flex gap-4 mb-4">
                <div className="w-1/2">
                   <label className="text-xs text-slate-500 block mb-1">Iterations</label>
                   <input type="number" value={mcIters} onChange={e => setMcIters(parseInt(e.target.value))} className="w-full px-2 py-1 text-sm border rounded" />
                </div>
                <div className="w-1/2">
                   <label className="text-xs text-slate-500 block mb-1">Noise (%)</label>
                   <input type="number" value={mcNoise} onChange={e => setMcNoise(parseFloat(e.target.value))} className="w-full px-2 py-1 text-sm border rounded" />
                </div>
             </div>

             <button 
                onClick={() => onRunMCAnalysis(mcIters, mcNoise / 100)}
                disabled={isFitting || isMCAnalysisRunning}
                className={`w-full py-2 px-4 rounded font-medium text-sm border transition-all
                  ${(isFitting || isMCAnalysisRunning)
                    ? 'border-slate-200 text-slate-400 cursor-not-allowed' 
                    : 'border-purple-600 text-purple-700 hover:bg-purple-50'
                  }
                `}
             >
                {isMCAnalysisRunning ? `Analyzing...` : 'Run Monte Carlo Analysis'}
             </button>

             {/* Results Table */}
             {mcAnalysisResults && (
               <div className="mt-4 overflow-x-auto">
                 <table className="w-full text-xs text-left">
                   <thead>
                     <tr className="border-b border-slate-200">
                       <th className="py-1 font-semibold text-slate-600">Param</th>
                       <th className="py-1 font-semibold text-slate-600">Mean</th>
                       <th className="py-1 font-semibold text-slate-600">95% CI</th>
                       <th className="py-1 font-semibold text-slate-600">Err%</th>
                     </tr>
                   </thead>
                   <tbody>
                     {mcAnalysisResults.map(res => (
                       <tr key={res.param} className="border-b border-slate-100 last:border-0">
                         <td className="py-1 text-slate-700 font-medium">{res.param}</td>
                         <td className="py-1 text-slate-600">{res.mean.toPrecision(4)}</td>
                         <td className="py-1 text-slate-500">
                           {res.ci95[0].toPrecision(3)} - {res.ci95[1].toPrecision(3)}
                         </td>
                         <td className={`py-1 font-bold ${res.relError > 10 ? 'text-red-500' : 'text-green-600'}`}>
                           {res.relError.toFixed(1)}%
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
             )}
          </div>
        )}

      </div>
    </div>
  );
};

export default ControlPanel;