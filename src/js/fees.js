// ========================================
// EU LOAN ESTIMATE - FEE CALCULATIONS
// ========================================

// Calculate one individual fee
export function calculateSingleFee(fee, principal, months) {

    if (!fee.name || fee.name.trim() === "") {
        throw new Error("Every fee must have a name.");
    }

    if (
        !Number.isFinite(Number(fee.value)) ||
        Number(fee.value) < 0
    ) {
        throw new Error("Fee values cannot be negative.");
    }

    if (principal <= 0 || months <= 0) {
        throw new Error("Invalid loan information.");
    }

    // Calculate the fee amount
    let amount;

    if (fee.type === "percentage") {
        amount = principal * (Number(fee.value) / 100);
    } else if (fee.type === "fixed") {
        amount = Number(fee.value);
    } else {
        throw new Error("Invalid fee type.");
    }

    // Determine how often the fee is charged
    if (fee.frequency === "monthly") {
        amount *= months;
    } else if (fee.frequency !== "one-time") {
        throw new Error("Invalid fee frequency.");
    }

    return Number(amount.toFixed(2));
}


// ========================================
// CALCULATE ALL LOAN FEES
// ========================================

export function calculateLoanFees(fees, principal, months) {

    if (!Array.isArray(fees)) {
        throw new Error("Invalid fee list.");
    }

    const result = {
        fees: [],
        totalFees: 0,
        financedFees: 0,
        upfrontFees: 0,
        deductedFees: 0,
        monthlyFees: 0,
        monthlyFeePerPayment: 0
    };

    fees.forEach(fee => {

        // Ignore disabled fees
        if (!fee.enabled) {
            return;
        }

        const amount = calculateSingleFee(
            fee,
            principal,
            months
        );

        // Add the calculated fee to the result
        result.fees.push({
            ...fee,
            calculatedAmount: amount
        });

        result.totalFees += amount;

        // Decide how the fee affects the loan
        switch (fee.treatment) {

            case "financed":
                result.financedFees += amount;
                break;

            case "upfront":
                result.upfrontFees += amount;
                break;

            case "deducted":
                result.deductedFees += amount;
                break;

            case "monthly":
                result.monthlyFees += amount;
                break;

            default:
                throw new Error("Invalid fee treatment.");
        }
    });

    // Spread monthly fees across the payment period
    result.monthlyFeePerPayment =
        result.monthlyFees / months;

    // Round the totals
    result.totalFees = Number(result.totalFees.toFixed(2));
    result.financedFees = Number(result.financedFees.toFixed(2));
    result.upfrontFees = Number(result.upfrontFees.toFixed(2));
    result.deductedFees = Number(result.deductedFees.toFixed(2));
    result.monthlyFees = Number(result.monthlyFees.toFixed(2));
    result.monthlyFeePerPayment =
        Number(result.monthlyFeePerPayment.toFixed(2));

    return result;
}

// ========================================
// SAVE AND MANAGE CUSTOM FEES
// ========================================

const FEE_STORAGE_KEY = "euLoanFees";

// Get all saved fees
export function getSavedFees() {
    return JSON.parse(
        localStorage.getItem(FEE_STORAGE_KEY) || "[]"
    );
}

// Save the complete fee list
export function saveFees(fees) {
    localStorage.setItem(
        FEE_STORAGE_KEY,
        JSON.stringify(fees)
    );
}

// Add a new fee
export function addFee(fee) {
    const fees = getSavedFees();

    const newFee = {
        id: Date.now(),
        ...fee,
        enabled: true
    };

    fees.push(newFee);
    saveFees(fees);

    return newFee;
}

// Delete a fee
export function deleteFee(id) {
    const fees = getSavedFees();

    const updatedFees = fees.filter(
        fee => fee.id !== id
    );

    saveFees(updatedFees);
}

// Update an existing fee
export function updateFee(id, updatedData) {
    const fees = getSavedFees();

    const updatedFees = fees.map(fee =>
        fee.id === id
            ? { ...fee, ...updatedData }
            : fee
    );

    saveFees(updatedFees);
}


// ========================================
// CLEAR ALL CUSTOM FEES
// ========================================

export function clearAllFees() {

    localStorage.removeItem(FEE_STORAGE_KEY);

}
