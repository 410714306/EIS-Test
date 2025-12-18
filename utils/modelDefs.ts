import { CircuitModelDefinition } from '../types';

export const MODELS: Record<string, CircuitModelDefinition> = {
  model1: {
    id: 'model1',
    name: 'Model 1 (R0+L+Randles+CPE)',
    description: 'R0 + L + (R1 || Q1) + Q2',
    params: ['R0', 'L', 'R1', 'Q1', 'alpha1', 'Q2', 'alpha2'],
    defaultValues: { R0: 10, L: 1e-6, R1: 100, Q1: 1e-4, alpha1: 0.9, Q2: 5e-4, alpha2: 0.8 },
    bounds: {
      R0: [0, 500], L: [0, 1e-3], R1: [0, 5000], 
      Q1: [1e-9, 1], alpha1: [0.3, 1],
      Q2: [1e-9, 1], alpha2: [0.3, 1]
    }
  },
  model2: {
    id: 'model2',
    name: 'Model 2 (R0+L+2xRandles)',
    description: 'R0 + L + (R1 || Q1) + (R2 || Q2)',
    params: ['R0', 'L', 'R1', 'Q1', 'alpha1', 'R2', 'Q2', 'alpha2'],
    defaultValues: { R0: 10, L: 1e-6, R1: 50, Q1: 1e-5, alpha1: 0.9, R2: 50, Q2: 1e-3, alpha2: 0.8 },
    bounds: {
      R0: [0, 500], L: [0, 1e-3], 
      R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1],
      R2: [0, 5000], Q2: [1e-9, 1], alpha2: [0.3, 1]
    }
  },
  model3: {
    id: 'model3',
    name: 'Model 3 (R0+L+3xRandles)',
    description: 'R0 + L + (R1||Q1) + (R2||Q2) + (R3||Q3)',
    params: ['R0', 'L', 'R1', 'Q1', 'alpha1', 'R2', 'Q2', 'alpha2', 'R3', 'Q3', 'alpha3'],
    defaultValues: { R0: 5, L: 1e-6, R1: 20, Q1: 1e-5, alpha1: 0.9, R2: 100, Q2: 1e-4, alpha2: 0.8, R3: 200, Q3: 1e-3, alpha3: 0.7 },
    bounds: {
      R0: [0, 500], L: [0, 1e-3],
      R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1],
      R2: [0, 5000], Q2: [1e-9, 1], alpha2: [0.3, 1],
      R3: [0, 5000], Q3: [1e-9, 1], alpha3: [0.3, 1]
    }
  },
  model4: {
    id: 'model4',
    name: 'Model 4 (R0+L+Randles+Warburg)',
    description: 'R0 + L + (R1 || Q1) + W1 (Series Warburg)',
    // Note: Typically Warburg is inside a Randles cell or series. Interpretation: (R0 + L) + (R1||Q1) + W_series
    params: ['R0', 'L', 'R1', 'Q1', 'alpha1', 'sigma'],
    defaultValues: { R0: 10, L: 1e-6, R1: 100, Q1: 1e-4, alpha1: 0.9, sigma: 50 },
    bounds: {
      R0: [0, 500], L: [0, 1e-3], R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1], sigma: [0.1, 1000]
    }
  },
  model5: {
    id: 'model5',
    name: 'Model 5 (R0+L+Randles+RandlesErhsler)',
    description: 'R0 + L + (R1||Q1) + (R2||C2)', // Ershler often implies ideal C
    params: ['R0', 'L', 'R1', 'Q1', 'alpha1', 'R2', 'C2'],
    defaultValues: { R0: 10, L: 1e-6, R1: 100, Q1: 1e-4, alpha1: 0.9, R2: 100, C2: 1e-4 },
    bounds: {
      R0: [0, 500], L: [0, 1e-3], R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1], R2: [0, 5000], C2: [1e-9, 1]
    }
  },
  model6: {
    id: 'model6',
    name: 'Model 6 (Classic Randles)',
    description: 'R0 + L + (Q1 || (R1 + W1))',
    params: ['R0', 'L', 'R1', 'Q1', 'alpha1', 'sigma'],
    defaultValues: { R0: 10, L: 1e-6, R1: 100, Q1: 1e-4, alpha1: 0.9, sigma: 100 },
    bounds: {
      R0: [0, 500], L: [0, 1e-3], R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1], sigma: [0.1, 5000]
    }
  },
  model7: {
    id: 'model7',
    name: 'Model 7 (Simple Randles)',
    description: 'R0 + L + (R1 || Q1)',
    params: ['R0', 'L', 'R1', 'Q1', 'alpha1'],
    defaultValues: { R0: 10, L: 1e-6, R1: 100, Q1: 1e-4, alpha1: 0.9 },
    bounds: {
      R0: [0, 500], L: [0, 1e-3], R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1]
    }
  },
  model8: {
    id: 'model8',
    name: 'Model 8 (Li-Ion: R0+L+SEI+Randles)',
    description: 'R0 + L + (R_sei||Q_sei) + (Q_dl || (R_ct + W))',
    params: ['R0', 'L', 'Rsei', 'Qsei', 'alphasei', 'Rct', 'Qdl', 'alphadl', 'sigma'],
    defaultValues: { R0: 5, L: 1e-7, Rsei: 10, Qsei: 1e-5, alphasei: 0.9, Rct: 50, Qdl: 1e-3, alphadl: 0.8, sigma: 20 },
    bounds: {
      R0: [0, 200], L: [0, 1e-5], 
      Rsei: [0, 1000], Qsei: [1e-9, 1], alphasei: [0.4, 1],
      Rct: [0, 1000], Qdl: [1e-9, 1], alphadl: [0.4, 1],
      sigma: [0.1, 1000]
    }
  },
  model9: {
    id: 'model9',
    name: 'Model 9 (Inductive Loop)',
    description: 'R0 + (Q1 || (R1 + L1))', // Or R0 + (Q1 || R1) + (R2 || L1) depending on implementation. Assuming R0 + (Q1 || (R1 + L1))
    params: ['R0', 'R1', 'Q1', 'alpha1', 'L1'],
    defaultValues: { R0: 10, R1: 100, Q1: 1e-4, alpha1: 0.9, L1: 0.1 },
    bounds: {
      R0: [0, 200], R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1], L1: [1e-6, 10]
    }
  },
  model10: {
    id: 'model10',
    name: 'Model 10 (2x Time Const + Warburg)',
    description: 'R0 + (R1||Q1) + (R2||Q2) + W1',
    params: ['R0', 'R1', 'Q1', 'alpha1', 'R2', 'Q2', 'alpha2', 'sigma'],
    defaultValues: { R0: 10, R1: 50, Q1: 1e-5, alpha1: 0.9, R2: 50, Q2: 1e-4, alpha2: 0.8, sigma: 20 },
    bounds: {
      R0: [0, 200], R1: [0, 5000], Q1: [1e-9, 1], alpha1: [0.3, 1],
      R2: [0, 5000], Q2: [1e-9, 1], alpha2: [0.3, 1], sigma: [0.1, 1000]
    }
  },
  model11: {
    id: 'model11',
    name: 'Model 11 (Coating A)',
    description: 'R0 + (Qc || (Rp + (Qdl || (Rct + W))))', // Nested
    // Simplified for stability: R0 + (Qc || Rp) + (Qdl || (Rct + W)) - usually coating is a separate time constant
    params: ['R0', 'Qc', 'alphac', 'Rp', 'Qdl', 'alphadl', 'Rct', 'sigma'],
    defaultValues: { R0: 10, Qc: 1e-6, alphac: 0.95, Rp: 1000, Qdl: 1e-4, alphadl: 0.8, Rct: 100, sigma: 50 },
    bounds: {
      R0: [0, 500], Qc: [1e-10, 1e-3], alphac: [0.5, 1], Rp: [1, 1e6],
      Qdl: [1e-9, 1], alphadl: [0.5, 1], Rct: [1, 1e5], sigma: [0.1, 5000]
    }
  },
  model12: {
    id: 'model12',
    name: 'Model 12 (Coating B)',
    description: 'R0 + (Qc || (Rp + (Qdl || Rct)))', // No Warburg
    params: ['R0', 'Qc', 'alphac', 'Rp', 'Qdl', 'alphadl', 'Rct'],
    defaultValues: { R0: 10, Qc: 1e-6, alphac: 0.95, Rp: 1000, Qdl: 1e-4, alphadl: 0.8, Rct: 100 },
    bounds: {
      R0: [0, 500], Qc: [1e-10, 1e-3], alphac: [0.5, 1], Rp: [1, 1e6],
      Qdl: [1e-9, 1], alphadl: [0.5, 1], Rct: [1, 1e5]
    }
  },
  model13: {
    id: 'model13',
    name: 'Model 13 (Finite Warburg)',
    description: 'R0 + (Q1 || (R1 + Wo))',
    params: ['R0', 'Q1', 'alpha1', 'R1', 'R_W', 'tau_W', 'alpha_W'],
    defaultValues: { R0: 10, Q1: 1e-4, alpha1: 0.9, R1: 100, R_W: 100, tau_W: 1, alpha_W: 0.5 },
    bounds: {
      R0: [0, 200], Q1: [1e-9, 1], alpha1: [0.4, 1], R1: [0, 5000],
      R_W: [1, 5000], tau_W: [0.01, 1000], alpha_W: [0.3, 1]
    }
  },
  model14: {
    id: 'model14',
    name: 'Model 14 (Gerischer)',
    description: 'R0 + (Q1 || (R1 + G))',
    params: ['R0', 'Q1', 'alpha1', 'R1', 'Y0_G', 'K_G'],
    defaultValues: { R0: 10, Q1: 1e-4, alpha1: 0.9, R1: 100, Y0_G: 1e-3, K_G: 10 },
    bounds: {
      R0: [0, 200], Q1: [1e-9, 1], alpha1: [0.4, 1], R1: [0, 5000],
      Y0_G: [1e-6, 1], K_G: [0.1, 1000]
    }
  }
};