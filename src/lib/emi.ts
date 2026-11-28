export interface EmiResult {
  monthlyEmi: number;
  principal: number;
  totalInterest: number;
  totalPayable: number;
  principalPct: number;
  interestPct: number;
}

export function calculateEmi(
  vehiclePrice: number,
  downPayment: number,
  annualRatePct: number,
  tenureMonths: number
): EmiResult {
  const principal = Math.max(0, Math.round(vehiclePrice - downPayment));
  if (principal === 0 || tenureMonths <= 0) {
    return {
      monthlyEmi: 0,
      principal: 0,
      totalInterest: 0,
      totalPayable: 0,
      principalPct: 100,
      interestPct: 0,
    };
  }

  const monthlyRate = annualRatePct / 12 / 100;
  let monthlyEmi: number;
  if (monthlyRate === 0) {
    monthlyEmi = Math.round(principal / tenureMonths);
  } else {
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    monthlyEmi = Math.round((principal * monthlyRate * factor) / (factor - 1));
  }

  const totalPayable = monthlyEmi * tenureMonths;
  const totalInterest = Math.max(0, totalPayable - principal);
  const principalPct = totalPayable > 0 ? Math.round((principal / totalPayable) * 100) : 100;
  const interestPct = 100 - principalPct;

  return {
    monthlyEmi,
    principal,
    totalInterest,
    totalPayable,
    principalPct,
    interestPct,
  };
}

