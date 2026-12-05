export function generatePaymentSchedule(
    principal,
    annualRate,
    months,
    method,
    financedFees = 0,
    monthlyFeePerPayment = 0
) {
    // The financed fee becomes part of the loan balance
    const financedPrincipal = principal + financedFees;

    const monthlyRate = annualRate / 100 / 12;
    const schedule = [];

    let balance = financedPrincipal;

    let monthlyPayment;

    // Calculate the regular monthly payment
    if (method.toLowerCase().includes("amort")) {

        if (monthlyRate === 0) {
            monthlyPayment = financedPrincipal / months;
        } else {
            const rateFactor = Math.pow(
                1 + monthlyRate,
                months
            );

            monthlyPayment =
                financedPrincipal *
                (monthlyRate * rateFactor) /
                (rateFactor - 1);
        }

    } else {

        const totalInterest =
            financedPrincipal *
            (annualRate / 100) *
            (months / 12);

        monthlyPayment =
            (financedPrincipal + totalInterest) / months;
    }

    // Generate each month's payment details
    for (let month = 1; month <= months; month++) {

        let interestPaid;
        let principalPaid;

        if (method.toLowerCase().includes("amort")) {

            interestPaid = balance * monthlyRate;

            principalPaid = monthlyPayment - interestPaid;

        } else {

            const totalInterest =
                financedPrincipal *
                (annualRate / 100) *
                (months / 12);

            interestPaid = totalInterest / months;
            principalPaid = financedPrincipal / months;
        }

        // Adjust the final principal payment
        // to clear the remaining balance
        if (month === months) {
            principalPaid = balance;
        }

        // Calculate the regular loan payment
        const loanPayment = principalPaid + interestPaid;

        // Add monthly fees to the payment
        const payment =
            loanPayment + monthlyFeePerPayment;

        // Update remaining balance
        balance -= principalPaid;

        if (month === months) {
            balance = 0;
        }

        schedule.push({
            month,
            payment: Number(payment.toFixed(2)),
            principalPaid: Number(principalPaid.toFixed(2)),
            interestPaid: Number(interestPaid.toFixed(2)),
            monthlyFee: Number(monthlyFeePerPayment.toFixed(2)),
            remainingBalance: Number(balance.toFixed(2))
        });
    }

    return schedule;
}
