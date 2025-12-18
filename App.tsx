import React, { useState, useEffect } from 'react';
import FileUpload from './components/FileUpload';
import ControlPanel from './components/ControlPanel';
import DataImportCard from './components/DataImportCard';
import { NyquistPlot, BodeModPlot, BodePhasePlot, ResidualsPlot } from './components/EISCharts';
import { parseEISCSV } from './utils/parser';
import { EISDataPoint, CircuitModelParams, MonteCarloStats } from './types';
import { calculateModelImpedance, calculateMagPhase } from './utils/math';
import { runMCMCFit, runMonteCarloAnalysis } from './utils/optimization';
import { MODELS } from './utils/modelDefs';

const App: React.FC = () => {
  const [data, setData] = useState<EISDataPoint[]>([]);
  
  const [selectedModel, setSelectedModel] = useState<string>('model1');
  const [params, setParams] = useState<CircuitModelParams>(MODELS['model1'].defaultValues);
  
  const [isFitting, setIsFitting] = useState(false);
  const [fitProgress, setFitProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Monte Carlo Analysis State
  const [isMCAnalysisRunning, setIsMCAnalysisRunning] = useState(false);
  const [mcAnalysisResults, setMcAnalysisResults] = useState<MonteCarloStats[] | undefined>(undefined);


  // When model selection changes, reset params to defaults for that model
  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId);
    const defs = MODELS[modelId];
    
    // Smart defaults if data exists (Preserve known resistances if switching models)
    let newParams = { ...defs.defaultValues };
    if (data.length > 0) {
       newParams = estimateInitialParams(data, modelId);
    }

    setParams(newParams);
    setMcAnalysisResults(undefined);
    
    // If we have data, update the fit line immediately
    if (data.length > 0) {
      updateFitData(data, newParams, modelId);
    }
  };

  // Helper: AI "Smart Guess" for initial parameters
  const estimateInitialParams = (dataPoints: EISDataPoint[], modelId: string): CircuitModelParams => {
    const defs = MODELS[modelId].defaultValues;
    const newP = { ...defs };

    // 1. Estimate R0 (High Frequency Intercept) -> Min Real Z
    const zReals = dataPoints.map(d => d.zReal);
    const minReal = Math.min(...zReals);
    // Add small buffer to avoid sticking to bounds
    const estR0 = Math.max(0.1, minReal * 0.95);
    
    // 2. Estimate Polarization Resistance (Diameter of semicircle) -> Max Real Z - Min Real Z
    const maxReal = Math.max(...zReals);
    const estRTotal = maxReal - minReal;
    const estR1 = Math.max(10, estRTotal); 

    // Update params if they exist in the model
    if (newP.hasOwnProperty('R0')) newP['R0'] = estR0;
    
    // Heuristic: Assign total resistance to R1, or split if multiple Rs
    if (newP.hasOwnProperty('R1')) newP['R1'] = estR1;
    if (newP.hasOwnProperty('Rct')) newP['Rct'] = estR1; // Common alias
    
    // If multiple R's (like Model 2), split them roughly
    if (modelId === 'model2' || modelId === 'model3') {
       if (newP.hasOwnProperty('R1')) newP['R1'] = estR1 * 0.5;
       if (newP.hasOwnProperty('R2')) newP['R2'] = estR1 * 0.5;
    }

    // Estimate Q/C capacitance based on peak frequency? 
    // Peak -Z'' typically occurs at w = 1/RC. 
    // Find index of max -Z''
    // This is a bit advanced for simple init, but helps convergence significantly.
    const maxImagIdx = dataPoints.reduce((maxIdx, d, idx, arr) => d.zImag < arr[maxIdx].zImag ? idx : maxIdx, 0); // zImag is typically negative
    // Note: stored zImag is actual value (negative). Min zImag is peak magnitude.
    // Let's assume stored zImag is standard convention: capacitive is negative.
    // So we look for minimum zImag (most negative).
    
    const peakFreq = dataPoints[maxImagIdx].freq;
    const wPeak = 2 * Math.PI * peakFreq;
    
    // C ~ 1 / (w * R)
    if (wPeak > 0 && estR1 > 0) {
       const estC = 1 / (wPeak * estR1);
       if (newP.hasOwnProperty('Q1')) newP['Q1'] = estC;
       if (newP.hasOwnProperty('C2')) newP['C2'] = estC;
       if (newP.hasOwnProperty('Qdl')) newP['Qdl'] = estC;
    }

    return newP;
  };

  const handleDataLoaded = (content: string) => {
    try {
      setError(null);
      const parsedData = parseEISCSV(content);
      if (parsedData.length === 0) {
        setError("No valid data found in file.");
        return;
      }
      
      // Perform AI Smart Guess
      const newParams = estimateInitialParams(parsedData, selectedModel);
      
      setParams(newParams);
      setMcAnalysisResults(undefined);

      // Recalculate model for initial view
      updateFitData(parsedData, newParams, selectedModel);
    } catch (err: any) {
      setError(err.message || "Error parsing file");
    }
  };

  const updateFitData = (currentData: EISDataPoint[], currentParams: CircuitModelParams, modelId: string) => {
    const newData = currentData.map(point => {
      const [mReal, mImag] = calculateModelImpedance(point.freq, currentParams, modelId);
      const { mag, phase } = calculateMagPhase(mReal, mImag);
      return {
        ...point,
        zRealFit: mReal,
        zImagFit: mImag,
        zMagFit: mag,
        phaseFit: phase
      };
    });
    setData(newData);
  };

  const handleFit = async (startParams: CircuitModelParams) => {
    if (data.length === 0) return;
    
    setIsFitting(true);
    setFitProgress(0);
    setMcAnalysisResults(undefined);

    try {
      // Configuration for MCMC / Simulated Annealing
      const config = {
        iterations: 2000,
        initialTemp: 1.0, // Initial temperature for SA
        coolingRate: 0.995, // Cooling rate per iteration
        stepSize: 0.05, // Initial step size (5% of normalized range)
        seed: 42
      };

      const optimizedParams = await runMCMCFit(selectedModel, startParams, data, config, (progress) => {
        setFitProgress(progress);
      });

      setParams(optimizedParams);
      updateFitData(data, optimizedParams, selectedModel);

    } catch (e) {
      console.error(e);
      setError("Optimization failed.");
    } finally {
      setIsFitting(false);
      setFitProgress(100);
    }
  };

  const handleMCAnalysis = async (iters: number, noise: number) => {
     if (data.length === 0) return;
     setIsMCAnalysisRunning(true);
     setFitProgress(0);
     
     try {
       const stats = await runMonteCarloAnalysis(
         selectedModel, 
         params, 
         data, 
         iters, 
         noise,
         (progress) => setFitProgress(progress)
       );
       setMcAnalysisResults(stats);
     } catch (e) {
       console.error(e);
       setError("Monte Carlo Analysis failed.");
     } finally {
       setIsMCAnalysisRunning(false);
       setFitProgress(100);
     }
  };

  const handleExport = () => {
    if (data.length === 0) return;
    
    const headers = [
      "Freq(Hz)", 
      "Z_Real_Exp(Ohm)", "Z_Imag_Exp(Ohm)", "Z_Mag_Exp(Ohm)", "Phase_Exp(Deg)",
      "Z_Real_Fit(Ohm)", "Z_Imag_Fit(Ohm)", "Z_Mag_Fit(Ohm)", "Phase_Fit(Deg)"
    ];
    
    const rows = data.map(d => [
      d.freq, 
      d.zReal, d.zImag, d.zMag, d.phase, 
      d.zRealFit ?? "", d.zImagFit ?? "", d.zMagFit ?? "", d.phaseFit ?? ""
    ].join(","));
    
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "eis_fit_results.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
             <div className="h-8 w-8 bg-science-600 rounded flex items-center justify-center text-white font-bold">Z</div>
             <h1 className="text-xl font-bold text-slate-800">React EIS Analyzer</h1>
          </div>
          <div className="text-sm text-slate-500">
            MCMC Fitting Engine
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        {data.length === 0 ? (
           <div className="max-w-xl mx-auto mt-12">
             <FileUpload onDataLoaded={handleDataLoaded} />
             
             {/* Example Data Text */}
             <div className="mt-8 p-4 bg-slate-100 rounded text-xs text-slate-500 font-mono whitespace-pre overflow-x-auto">
               <p className="font-bold mb-2">Supported Columns (Auto-detected):</p>
               Frequency (Hz), Z' (Ohms), -Z" (Ohms), |Z| (Ohms), Phase (deg)
               <p className="mt-2 text-slate-400 italic">Compatible with Potentiostatic EIS data formats.</p>
             </div>
           </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Controls */}
            <div className="lg:col-span-1 space-y-6">
              
              <DataImportCard 
                pointCount={data.length}
                onDataLoaded={handleDataLoaded}
                onExport={handleExport}
              />

              <ControlPanel 
                initialParams={params}
                selectedModelId={selectedModel}
                onModelChange={handleModelChange}
                onFit={handleFit} 
                isFitting={isFitting} 
                progress={fitProgress}
                onRunMCAnalysis={handleMCAnalysis}
                isMCAnalysisRunning={isMCAnalysisRunning}
                mcAnalysisResults={mcAnalysisResults}
              />
              
              <div className="text-center">
                 <button 
                   onClick={() => setData([])}
                   className="text-sm text-slate-400 hover:text-science-600"
                 >
                   Clear All Data
                 </button>
              </div>
            </div>

            {/* Right Column: Charts */}
            <div className="lg:col-span-2 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <NyquistPlot data={data} />
                <BodeModPlot data={data} />
                <BodePhasePlot data={data} />
                {data[0].zRealFit !== undefined && (
                  <div className="md:col-span-1 h-full">
                     {/* Placeholder for layout balance */}
                  </div>
                )}
                <div className="col-span-1 md:col-span-2">
                   <ResidualsPlot data={data} />
                </div>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default App;