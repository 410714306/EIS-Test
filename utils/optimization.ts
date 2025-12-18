import { CircuitModelParams, EISDataPoint, OptimizationConfig, MonteCarloStats } from '../types';
import { calculateModelImpedance, generateGaussianNoise } from './math';
import { MODELS } from './modelDefs';

// --- MCMC / Simulated Annealing Optimizer ---

export const runMCMCFit = async (
  modelId: string,
  initialParams: CircuitModelParams,
  data: EISDataPoint[],
  config: OptimizationConfig,
  onProgress: (progress: number) => void
): Promise<CircuitModelParams> => {
  
  const modelDef = MODELS[modelId];
  if (!modelDef) throw new Error("Invalid Model ID");

  const keys = modelDef.params;
  const boundsObj = modelDef.bounds;

  // Helper: Params Object <-> Array
  const paramsToArray = (p: CircuitModelParams): number[] => keys.map(k => p[k] || 0);
  
  const arrayToParams = (arr: number[]): CircuitModelParams => {
    const res: CircuitModelParams = {};
    keys.forEach((k, i) => { res[k] = arr[i]; });
    return res;
  };

  const getBounds = (idx: number) => boundsObj[keys[idx]] || [0, 1e6];

  // Helper: Log-transform for positive parameters to handle scales better
  // We work in "normalized log space" for stability: 0..1 map to log(min)..log(max)
  const toInternal = (val: number, min: number, max: number) => {
    const safeVal = Math.max(min + 1e-12, Math.min(max - 1e-12, val));
    return (Math.log(safeVal) - Math.log(min)) / (Math.log(max) - Math.log(min));
  };

  const fromInternal = (norm: number, min: number, max: number) => {
    // Clamp norm to 0-1
    const n = Math.max(0, Math.min(1, norm));
    const logVal = n * (Math.log(max) - Math.log(min)) + Math.log(min);
    return Math.exp(logVal);
  };

  // Cost Calculation (Weighted SSE)
  const calculateCost = (thetaNorm: number[]) => {
    const pReal = thetaNorm.map((val, i) => {
        const [min, max] = getBounds(i);
        return fromInternal(val, min, max);
    });
    const p = arrayToParams(pReal);

    let cost = 0;
    for (const point of data) {
      const [mReal, mImag] = calculateModelImpedance(point.freq, p, modelId);
      
      // Chi-squared like weighting: (diff / |Z|)^2
      const weight = 1.0 / (point.zMag * point.zMag); 
      
      const diffReal = mReal - point.zReal;
      const diffImag = mImag - point.zImag;
      cost += (diffReal * diffReal + diffImag * diffImag) * weight;
    }
    return cost;
  };

  // --- Simulated Annealing Setup ---
  
  // Initial State
  let currentTheta = paramsToArray(initialParams).map((val, i) => {
      const [min, max] = getBounds(i);
      return toInternal(val, min, max);
  });

  let currentCost = calculateCost(currentTheta);
  
  // Best State Tracking
  let bestTheta = [...currentTheta];
  let bestCost = currentCost;

  let temperature = config.initialTemp;
  const coolingRate = config.coolingRate; // e.g. 0.995 per step
  let stepSize = config.stepSize; // e.g. 0.05 (5% of log range)

  // Adaptive step counters
  let accepted = 0;
  const batchSize = 100;

  console.log(`Starting MCMC/SA Fit for ${modelId}. Initial Cost: ${bestCost.toExponential(4)}`);

  return new Promise((resolve) => {
    const iterate = (k: number) => {
        if (k >= config.iterations) {
            // Finish
            const finalParams = arrayToParams(bestTheta.map((val, i) => {
                const [min, max] = getBounds(i);
                return fromInternal(val, min, max);
            }));
            resolve(finalParams);
            return;
        }

        // 1. Propose New State
        const proposedTheta = currentTheta.map(val => {
            // Random Gaussian Step
            const r = (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2; // Approx Gaussian
            let newVal = val + r * stepSize;
            // Reflective boundaries to keep in 0-1
            if (newVal < 0) newVal = -newVal;
            if (newVal > 1) newVal = 2 - newVal;
            return Math.max(0, Math.min(1, newVal));
        });

        // 2. Calculate Energy (Cost)
        const proposedCost = calculateCost(proposedTheta);

        // 3. Metropolis Criterion
        const deltaE = proposedCost - currentCost;
        let accept = false;

        if (deltaE < 0) {
            accept = true;
        } else {
            const prob = Math.exp(-deltaE / temperature);
            if (Math.random() < prob) {
                accept = true;
            }
        }

        if (accept) {
            currentTheta = proposedTheta;
            currentCost = proposedCost;
            accepted++;
            
            // Keep track of global best
            if (currentCost < bestCost) {
                bestCost = currentCost;
                bestTheta = [...currentTheta];
            }
        }

        // 4. Cooling
        temperature *= coolingRate;

        // 5. Adaptive Step Size (Every batch)
        if ((k + 1) % batchSize === 0) {
            const acceptanceRate = accepted / batchSize;
            // Target ~23% acceptance for optimal mixing in high dim, 
            // but for annealing we usually start high and end low.
            // Simple heuristic: if too low, shrink step; if too high, grow step.
            if (acceptanceRate < 0.1) stepSize *= 0.8;
            else if (acceptanceRate > 0.4) stepSize *= 1.2;
            // Clamp step size
            stepSize = Math.max(0.001, Math.min(0.2, stepSize));
            
            accepted = 0;
        }

        // UI Updates
        if (k % 50 === 0) {
            onProgress((k / config.iterations) * 100);
            setTimeout(() => iterate(k + 1), 0);
        } else {
            iterate(k + 1);
        }
    };

    iterate(0);
  });
};


// --- Monte Carlo Uncertainty Analysis ---

export const runMonteCarloAnalysis = async (
  modelId: string,
  baseParams: CircuitModelParams,
  baseData: EISDataPoint[],
  iterations: number,
  noiseLevel: number, // percentage (e.g., 0.01 for 1%)
  onProgress: (progress: number) => void
): Promise<MonteCarloStats[]> => {
  
  const results: CircuitModelParams[] = [];
  
  // Config for the "fast" fits during MC analysis
  const mcFitConfig: OptimizationConfig = {
    iterations: 400, // Fewer iterations for speed
    initialTemp: 0.1, // Start cooler, we are close to optimum
    coolingRate: 0.95,
    stepSize: 0.02,
    seed: 0
  };

  for (let i = 0; i < iterations; i++) {
    // 1. Generate Noisy Data
    const noisyData = baseData.map(p => {
      const zMag = p.zMag;
      // Add Gaussian noise to Real and Imag parts proportional to Magnitude
      const noiseReal = generateGaussianNoise(0, zMag * noiseLevel);
      const noiseImag = generateGaussianNoise(0, zMag * noiseLevel);
      
      const newReal = p.zReal + noiseReal;
      const newImag = p.zImag + noiseImag;
      
      // Removed invalid and unused call to calculateModelImpedance here
      
      return {
        ...p,
        zReal: newReal,
        zImag: newImag,
        zMag: Math.sqrt(newReal*newReal + newImag*newImag),
        phase: Math.atan2(newImag, newReal) * 180 / Math.PI
      };
    });

    // 2. Refit
    const fitParams = await runMCMCFit(modelId, baseParams, noisyData, mcFitConfig, () => {});
    results.push(fitParams);
    
    onProgress(((i + 1) / iterations) * 100);
    // Yield to UI
    await new Promise(r => setTimeout(r, 0));
  }

  // 3. Statistics
  const modelDef = MODELS[modelId];
  const stats: MonteCarloStats[] = modelDef.params.map(key => {
    const values = results.map(r => r[key]).sort((a, b) => a - b);
    
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    // 95% CI (Percentile method)
    const lowerIdx = Math.floor(values.length * 0.025);
    const upperIdx = Math.floor(values.length * 0.975);
    const lower = values[lowerIdx];
    const upper = values[upperIdx];

    return {
      param: key,
      mean,
      stdDev,
      ci95: [lower, upper],
      relError: (mean !== 0) ? (stdDev / Math.abs(mean)) * 100 : 0
    };
  });

  return stats;
};
