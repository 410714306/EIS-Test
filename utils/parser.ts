import { EISDataPoint } from '../types';

export const parseEISCSV = (text: string): EISDataPoint[] => {
  const lines = text.split('\n');
  const data: EISDataPoint[] = [];

  // 1. Identify header row index
  let headerIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const lineLower = lines[i].toLowerCase();
    // Look for key columns to identify the header line
    if (lineLower.includes('frequency') && (lineLower.includes("z'") || lineLower.includes("z_real"))) {
      headerIndex = i;
      break;
    }
  }

  // Fallback: just look for frequency
  if (headerIndex === -1) {
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes('frequency')) {
            headerIndex = i;
            break;
        }
    }
  }

  if (headerIndex === -1) {
    throw new Error("Could not find header row containing 'Frequency'");
  }

  // 2. Parse Headers
  // We split by comma and clean up whitespace and quotes
  const headers = lines[headerIndex].split(',').map(h => h.trim().toLowerCase().replace(/^"|"$/g, ''));
  
  const findIdx = (patterns: string[]) => headers.findIndex(h => patterns.some(p => h.includes(p)));

  const idxFreq = findIdx(['frequency', 'freq', 'hz']);
  const idxZReal = findIdx(["z'", "z_real", "re(z)", "real"]);
  const idxZMod = findIdx(["|z|", "magnitude", "modulus"]);
  const idxPhase = findIdx(["phase", "deg", "theta"]);

  // Special handling for Imaginary Z
  // The file might have -Z" (Ohms) or Z" (Ohms) or Z_imag
  // We prioritize finding the specific column provided in the user's file: -Z"
  // Note: CSV might represent " as "" inside a quoted string, or just " in a raw string.
  // We look for the substring -z" or -z''
  const idxZImagNeg = findIdx(["-z\"", "-z''", "-z_imag"]);
  const idxZImagPos = findIdx(["z\"", "z''", "z_imag", "im(z)"]);

  if (idxFreq === -1 || idxZReal === -1) {
    throw new Error("Missing required columns (Frequency, Z'). Please check CSV format.");
  }

  // We need at least one imaginary column component or Phase+|Z| to reconstruct (but code assumes cartesian for now)
  if (idxZImagNeg === -1 && idxZImagPos === -1 && (idxZMod === -1 || idxPhase === -1)) {
     throw new Error("Missing Z'' (Imaginary) or Magnitude/Phase columns.");
  }

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Naive comma split - works for standard number CSVs
    const parts = line.split(',');
    
    // Basic bounds check
    if (parts.length <= idxFreq || parts.length <= idxZReal) continue;

    const freq = parseFloat(parts[idxFreq]);
    const zReal = parseFloat(parts[idxZReal]);
    let zImag = 0;
    
    // Determine Z Imaginary
    if (idxZImagNeg !== -1 && parts.length > idxZImagNeg) {
        // Column is -Z". Value is 1.17 implies Z" is -1.17? 
        // Or Column is -Z". Value is -1.17 implies -Z" = -1.17 -> Z" = 1.17.
        // Usually in EIS data files like Gamry, the column "-Z''" contains positive values for capacitive loops.
        // But the user's data shows "-Z\" (Ohms)" with value "-1.17" and Phase "54".
        // If Phase is 54 (positive), Z" must be positive.
        // If -Z" column is -1.17, then Z" = -(-1.17) = 1.17. Correct.
        // So: zImag = -1 * parseFloat(columnValue).
        const val = parseFloat(parts[idxZImagNeg]);
        if (!isNaN(val)) zImag = -val;
    } else if (idxZImagPos !== -1 && parts.length > idxZImagPos) {
        const val = parseFloat(parts[idxZImagPos]);
        if (!isNaN(val)) zImag = val;
    } else if (idxZMod !== -1 && idxPhase !== -1) {
        // Reconstruct from Bode if cartesian missing
        const mag = parseFloat(parts[idxZMod]);
        const ph = parseFloat(parts[idxPhase]);
        if (!isNaN(mag) && !isNaN(ph)) {
            // zReal and zImag from polar
            // We use the real column if present, but for imag:
            zImag = mag * Math.sin(ph * Math.PI / 180);
        }
    }

    if (!isNaN(freq) && !isNaN(zReal) && !isNaN(zImag)) {
      // Get or Calculate Magnitude and Phase
      let zMag = 0;
      let phase = 0;

      if (idxZMod !== -1 && parts.length > idxZMod) {
          zMag = parseFloat(parts[idxZMod]);
      }
      if (isNaN(zMag) || zMag === 0) {
          zMag = Math.sqrt(zReal*zReal + zImag*zImag);
      }

      if (idxPhase !== -1 && parts.length > idxPhase) {
          phase = parseFloat(parts[idxPhase]);
      } 
      if (isNaN(phase)) {
          phase = Math.atan2(zImag, zReal) * 180 / Math.PI;
      }

      data.push({
        freq,
        zReal,
        zImag,
        zMag,
        phase
      });
    }
  }

  // Sort by Frequency descending (standard for EIS)
  return data.sort((a, b) => b.freq - a.freq);
};