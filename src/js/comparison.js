import {
    calculateFlatInterest,
    calculateAmortizedInterest
} from "./calculations.js";

import {
    calculateLoanFees,
    getSavedFees
} from "./fees.js";


// ========================================
// CALCULATE ONE LOAN OPTION
// ========================================

function calculateLoanOption(loan) {

    if (
        loan.amount <= 0 ||
        loan.rate < 0 ||
        loan.months <= 0 ||
        !Number.isInteger(loan.months)
    ) {
        throw new Error("Please enter valid loan information.");
    }

    // Get all enabled saved fees
    const savedFees = getSavedFees();

    // Calculate fees for this loan option
    const feeSummary = calculateLoanFees(
        savedFees,
        loan.amount,
        loan.months
    );

    // Calculate the amount that will be financed
    const adjustedPrincipal =
        loan.amount + feeSummary.financedFees;

    // Calculate loan interest
    let result;

    if (loan.method.toLowerCase().includes("amort")) {

        result = calculateAmortizedInterest(
            adjustedPrincipal,
            loan.rate,
            loan.months
        );

    } else {

        result = calculateFlatInterest(
            adjustedPrincipal,
            loan.rate,
            loan.months
        );
    }

    // Add monthly fees to the regular payment
    const monthlyPayment =
        result.monthlyPayment +
        feeSummary.monthlyFeePerPayment;

    // Add monthly fees to total repayment
    const totalRepayment =
        result.totalRepayment +
        feeSummary.monthlyFees;

    // Calculate amount received after deducted fees
    const netAmountReceived =
        loan.amount - feeSummary.deductedFees;

    return {
        ...loan,

        originalPrincipal: loan.amount,
        financedPrincipal: adjustedPrincipal,

        monthlyPayment,
        totalInterest: result.totalInterest,
        totalRepayment,

        netAmountReceived,

        fees: feeSummary
    };
}


// ========================================
// COMPARE TWO LOAN OPTIONS
// ========================================

export function compareLoans(loanA, loanB) {

    const firstLoan = calculateLoanOption(loanA);
    const secondLoan = calculateLoanOption(loanB);

    const difference = Math.abs(
        firstLoan.totalRepayment -
        secondLoan.totalRepayment
    );

    let lowerCost;

    if (
        firstLoan.totalRepayment <
        secondLoan.totalRepayment
    ) {

        lowerCost = "Loan A";

    } else if (
        secondLoan.totalRepayment <
        firstLoan.totalRepayment
    ) {

        lowerCost = "Loan B";

    } else {

        lowerCost =
            "Both loans have the same estimated repayment.";
    }

    return {
        loanA: firstLoan,
        loanB: secondLoan,
        difference,
        lowerCost
    };
}
