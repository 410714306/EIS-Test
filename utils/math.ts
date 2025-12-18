import { CircuitModelParams } from '../types';

export const PI = Math.PI;

// --- Complex Number Library ---

export const complexAdd = (r1: number, i1: number, r2: number, i2: number): [number, number] => [r1 + r2, i1 + i2];
export const complexSub = (r1: number, i1: number, r2: number, i2: number): [number, number] => [r1 - r2, i1 - i2];

export const complexMult = (r1: number, i1: number, r2: number, i2: number): [number, number] => 
  [r1 * r2 - i1 * i2, r1 * i2 + i1 * r2];

export const complexDiv = (r1: number, i1: number, r2: number, i2: number): [number, number] => {
  const den = r2 * r2 + i2 * i2;
  if (den === 0) return [0, 0];
  return [(r1 * r2 + i1 * i2) / den, (i1 * r2 - r1 * i2) / den];
};

export const complexInv = (r: number, i: number): [number, number] => complexDiv(1, 0, r, i);

export const complexSqrt = (r: number, i: number): [number, number] => {
  const mag = Math.sqrt(r * r + i * i);
  const angle = Math.atan2(i, r);
  const sqrtMag = Math.sqrt(mag);
  const sqrtAngle = angle / 2;
  return [sqrtMag * Math.cos(sqrtAngle), sqrtMag * Math.sin(sqrtAngle)];
};

// Hyperbolic Cotangent: coth(z) = (e^2z + 1) / (e^2z - 1)
// For small z, coth(z) ~ 1/z. For large z, coth(z) ~ 1.
// We implement standard complex coth.
export const complexCoth = (r: number, i: number): [number, number] => {
  // coth(x+iy) = (sinh(2x) - i sin(2y)) / (cosh(2x) - cos(2y))
  const den = Math.cosh(2 * r) - Math.cos(2 * i);
  if (Math.abs(den) < 1e-12) return [0, 0]; // Singularity check
  const real = Math.sinh(2 * r) / den;
  const imag = -Math.sin(2 * i) / den;
  return [real, imag];
};

// --- Impedance Elements ---

// Resistor: Z = R
const impR = (R: number): [number, number] => [R, 0];

// Inductor: Z = jwL
const impL = (w: number, L: number): [number, number] => [0, w * L];

// Capacitor: Z = 1/jwC = -j/wC
const impC = (w: number, C: number): [number, number] => [0, -1 / (w * C)];

// CPE: Z = 1 / (Q * (jw)^alpha)
const impCPE = (w: number, Q: number, alpha: number): [number, number] => {
  const mag = Math.pow(w, alpha);
  const ang = (alpha * PI) / 2;
  const denReal = Q * mag * Math.cos(ang);
  const denImag = Q * mag * Math.sin(ang);
  return complexDiv(1, 0, denReal, denImag);
};

// Infinite Warburg: Z = sigma * (1-j) / sqrt(w) = sigma/sqrt(w) - j*sigma/sqrt(w)
// Actually standard Warburg is often Z = sigma * (1-j) * w^(-0.5) * sqrt(2) in some contexts,
// but typical electrochem definition: Z = sigma / sqrt(w) - j * sigma / sqrt(w)
const impWarburg = (w: number, sigma: number): [number, number] => {
  const val = sigma / Math.sqrt(w);
  return [val, -val];
};

// Finite Warburg (Open Circuit / Transmissive Boundary)
// Z = R_w * coth((jw * tau)^alpha) / (jw * tau)^alpha  (Generalized)
// Standard Finite Warburg often fixes alpha=0.5: Z = R_w * coth(sqrt(jw*tau)) / sqrt(jw*tau)
const impFiniteWarburg = (w: number, Rw: number, tau: number, alpha: number = 0.5): [number, number] => {
  // s = jw
  // arg = (jw * tau)^alpha
  // Let's implement simpler alpha=0.5 case if alpha not provided, but full generalized here:
  
  // (jw*tau)^alpha
  const baseMag = w * tau;
  const baseAng = PI / 2;
  const powMag = Math.pow(baseMag, alpha);
  const powAng = baseAng * alpha;
  const argReal = powMag * Math.cos(powAng);
  const argImag = powMag * Math.sin(powAng); // This is denominator (unscaled by Rw) and input to coth

  // coth(arg)
  const [cothR, cothI] = complexCoth(argReal, argImag);

  // Z = Rw * coth / arg
  // Numerator: Rw * (cothR + j cothI)
  const numR = Rw * cothR;
  const numI = Rw * cothI;

  return complexDiv(numR, numI, argReal, argImag);
};

// Gerischer Element
// Z = 1 / (Y0 * sqrt(K + jw))
const impGerischer = (w: number, Y0: number, K: number): [number, number] => {
  // K + jw
  const termR = K;
  const termI = w;
  
  // sqrt(K+jw)
  const [sqrtR, sqrtI] = complexSqrt(termR, termI);
  
  // Denom: Y0 * sqrt
  const denR = Y0 * sqrtR;
  const denI = Y0 * sqrtI;
  
  return complexDiv(1, 0, denR, denI);
};

// Parallel combination: Z = 1 / (1/Z1 + 1/Z2)
const impPar = (z1: [number, number], z2: [number, number]): [number, number] => {
  const [y1r, y1i] = complexInv(z1[0], z1[1]);
  const [y2r, y2i] = complexInv(z2[0], z2[1]);
  return complexInv(y1r + y2r, y1i + y2i);
};

// Series combination
const impSer = (z1: [number, number], z2: [number, number]): [number, number] => 
  complexAdd(z1[0], z1[1], z2[0], z2[1]);


// --- Main Calculation Engine ---

export const calculateModelImpedance = (freq: number, params: CircuitModelParams, modelId: string): [number, number] => {
  const w = 2 * PI * freq;
  
  // Safely get param or 0
  const p = (key: string) => params[key] || 0;

  switch (modelId) {
    case 'model1': {
      // R0 + L + (R1 || Q1) + Q2
      const zR0 = impR(p('R0'));
      const zL = impL(w, p('L'));
      const zRandles = impPar(impR(p('R1')), impCPE(w, p('Q1'), p('alpha1')));
      const zQ2 = impCPE(w, p('Q2'), p('alpha2'));
      return impSer(impSer(zR0, zL), impSer(zRandles, zQ2));
    }

    case 'model2': {
       // R0 + L + (R1 || Q1) + (R2 || Q2)
       const zS = impSer(impR(p('R0')), impL(w, p('L')));
       const zP1 = impPar(impR(p('R1')), impCPE(w, p('Q1'), p('alpha1')));
       const zP2 = impPar(impR(p('R2')), impCPE(w, p('Q2'), p('alpha2')));
       return impSer(zS, impSer(zP1, zP2));
    }

    case 'model3': {
        // R0 + L + (R1||Q1) + (R2||Q2) + (R3||Q3)
        const zS = impSer(impR(p('R0')), impL(w, p('L')));
        const zP1 = impPar(impR(p('R1')), impCPE(w, p('Q1'), p('alpha1')));
        const zP2 = impPar(impR(p('R2')), impCPE(w, p('Q2'), p('alpha2')));
        const zP3 = impPar(impR(p('R3')), impCPE(w, p('Q3'), p('alpha3')));
        return impSer(impSer(zS, zP1), impSer(zP2, zP3));
    }

    case 'model4': {
        // R0 + L + (R1 || Q1) + W_series
        // The description in prompt says "R0+L+Randles+Warburg". Usually this means R0 + L + (R1 || Q1) + W.
        const zBase = impSer(impR(p('R0')), impL(w, p('L')));
        const zRandles = impPar(impR(p('R1')), impCPE(w, p('Q1'), p('alpha1')));
        const zW = impWarburg(w, p('sigma'));
        return impSer(impSer(zBase, zRandles), zW);
    }

    case 'model5': {
        // R0 + L + (R1||Q1) + (R2||C2)
        const zBase = impSer(impR(p('R0')), impL(w, p('L')));
        const zP1 = impPar(impR(p('R1')), impCPE(w, p('Q1'), p('alpha1')));
        const zP2 = impPar(impR(p('R2')), impC(w, p('C2')));
        return impSer(zBase, impSer(zP1, zP2));
    }

    case 'model6': {
        // Classic Randles: R0 + L + (Q1 || (R1 + W1))
        const zBase = impSer(impR(p('R0')), impL(w, p('L')));
        const zBranch2 = impSer(impR(p('R1')), impWarburg(w, p('sigma'))); // R + W
        const zMain = impPar(impCPE(w, p('Q1'), p('alpha1')), zBranch2); // Q || (R+W)
        return impSer(zBase, zMain);
    }

    case 'model7': {
        // Simple Randles: R0 + L + (R1 || Q1)
        const zBase = impSer(impR(p('R0')), impL(w, p('L')));
        const zLoop = impPar(impR(p('R1')), impCPE(w, p('Q1'), p('alpha1')));
        return impSer(zBase, zLoop);
    }

    case 'model8': {
        // Li-Ion: R0 + L + (R_sei||Q_sei) + (Q_dl || (R_ct + W))
        const zBase = impSer(impR(p('R0')), impL(w, p('L')));
        const zSEI = impPar(impR(p('Rsei')), impCPE(w, p('Qsei'), p('alphasei')));
        const zFaradaic = impSer(impR(p('Rct')), impWarburg(w, p('sigma')));
        const zDL = impPar(impCPE(w, p('Qdl'), p('alphadl')), zFaradaic);
        return impSer(zBase, impSer(zSEI, zDL));
    }

    case 'model9': {
        // Inductive Loop: R0 + (Q1 || (R1 + L1))
        const zR0 = impR(p('R0'));
        const zBranch = impSer(impR(p('R1')), impL(w, p('L1')));
        const zLoop = impPar(impCPE(w, p('Q1'), p('alpha1')), zBranch);
        return impSer(zR0, zLoop);
    }

    case 'model10': {
        // 2x Time Const + Warburg: R0 + (R1||Q1) + (R2||Q2) + W1 (Series)
        const zR0 = impR(p('R0'));
        const zP1 = impPar(impR(p('R1')), impCPE(w, p('Q1'), p('alpha1')));
        const zP2 = impPar(impR(p('R2')), impCPE(w, p('Q2'), p('alpha2')));
        const zW = impWarburg(w, p('sigma'));
        return impSer(impSer(zR0, zP1), impSer(zP2, zW));
    }

    case 'model11': {
        // Coating A: R0 + (Qc || (Rp + (Qdl || (Rct + W))))
        const zFaradaic = impSer(impR(p('Rct')), impWarburg(w, p('sigma'))); // Rct + W
        const zDL = impPar(impCPE(w, p('Qdl'), p('alphadl')), zFaradaic); // Qdl || (Rct+W)
        const zPore = impSer(impR(p('Rp')), zDL); // Rp + ...
        const zCoating = impPar(impCPE(w, p('Qc'), p('alphac')), zPore); // Qc || ...
        return impSer(impR(p('R0')), zCoating);
    }

    case 'model12': {
        // Coating B: R0 + (Qc || (Rp + (Qdl || Rct)))
        const zDL = impPar(impCPE(w, p('Qdl'), p('alphadl')), impR(p('Rct'))); // Qdl || Rct
        const zPore = impSer(impR(p('Rp')), zDL); 
        const zCoating = impPar(impCPE(w, p('Qc'), p('alphac')), zPore);
        return impSer(impR(p('R0')), zCoating);
    }

    case 'model13': {
        // Finite Warburg: R0 + (Q1 || (R1 + Wo))
        const zR0 = impR(p('R0'));
        // Wo = Finite Warburg
        const zWo = impFiniteWarburg(w, p('R_W'), p('tau_W'), p('alpha_W'));
        const zBranch = impSer(impR(p('R1')), zWo);
        const zLoop = impPar(impCPE(w, p('Q1'), p('alpha1')), zBranch);
        return impSer(zR0, zLoop);
    }

    case 'model14': {
        // Gerischer: R0 + (Q1 || (R1 + G))
        // Or sometimes just R0 + G. Prompt says R0+(Q||G) in title but "R0 + (Q1 || (R1 + G))" is safer generic.
        // Prompt list says: "Model 14 (Gerischer: R0+(Q||G))". Let's assume R0 + (Q || G)
        const zR0 = impR(p('R0'));
        const zG = impGerischer(w, p('Y0_G'), p('K_G'));
        // If prompt implies Q||G:
        const zLoop = impPar(impCPE(w, p('Q1'), p('alpha1')), zG);
        return impSer(zR0, zLoop);
    }

    default:
      return [0, 0];
  }
};

export const calculateMagPhase = (real: number, imag: number) => {
  const mag = Math.sqrt(real * real + imag * imag);
  const phaseRad = Math.atan2(imag, real);
  const phaseDeg = (phaseRad * 180) / PI;
  return { mag, phase: phaseDeg };
};

// Box-Muller transform for standard normal distribution
export const generateGaussianNoise = (mean: number, stdDev: number): number => {
  const u1 = Math.random();
  const u2 = Math.random();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * PI * u2);
  return z0 * stdDev + mean;
};