// ========================================
// FLAT INTEREST CALCULATION
// ========================================

export function calculateFlatInterest(
    principal,
    annualRate,
    months
) {
    const rate = annualRate / 100;
    const years = months / 12;

    const totalInterest = principal * rate * years;
    const totalRepayment = principal + totalInterest;
    const monthlyPayment = totalRepayment / months;

    return {
        monthlyPayment,
        totalInterest,
        totalRepayment
    };
}


// ========================================
// AMORTIZED INTEREST CALCULATION
// ========================================

export function calculateAmortizedInterest(
    principal,
    annualRate,
    months
) {
    const monthlyRate = annualRate / 100 / 12;

    let monthlyPayment;

    // Special case: no interest
    if (monthlyRate === 0) {
        monthlyPayment = principal / months;
    } else {
        const rateFactor = Math.pow(1 + monthlyRate, months);

        monthlyPayment =
            principal *
            (monthlyRate * rateFactor) /
            (rateFactor - 1);
    }

    const totalRepayment = monthlyPayment * months;
    const totalInterest = totalRepayment - principal;

    return {
        monthlyPayment,
        totalInterest,
        totalRepayment
    };
}
