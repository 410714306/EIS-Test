export interface EISDataPoint {
  freq: number;
  zReal: number;
  zImag: number; // Stored as actual Z" (usually negative for capacitive)
  zMag: number;
  phase: number;
  // Fit data placeholder
  zRealFit?: number;
  zImagFit?: number;
  zMagFit?: number;
  phaseFit?: number;
}

// Dynamic Parameter Map
export type CircuitModelParams = Record<string, number>;

export interface CircuitModelDefinition {
  id: string;
  name: string;
  description: string;
  params: string[]; // List of parameter keys
  defaultValues: CircuitModelParams;
  bounds: Record<string, [number, number]>;
}

export interface OptimizationConfig {
  iterations: number;
  initialTemp: number;
  coolingRate: number;
  stepSize: number;
  seed: number;
}

export interface MonteCarloStats {
  param: string;
  mean: number;
  stdDev: number;
  ci95: [number, number]; // [Lower, Upper]
  relError: number; // (stdDev / mean) * 100
}