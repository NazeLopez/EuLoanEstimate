import {
    calculateFlatInterest,
    calculateAmortizedInterest
} from "./calculations.js";

import {
    generatePaymentSchedule
} from "./schedule.js";

import { compareLoans } from "./comparison.js";

import { renderAnalytics } from "./analytics.js";

import {
    getLoanHistory,
    saveLoan,
    deleteLoan,
    clearLoanHistory
} from "./history.js";

import {
    exportLoanHistory,
    importLoanHistory
} from "./backup.js";

import {
    getSavedFees,
    addFee,
    deleteFee,
    updateFee,
    calculateLoanFees,
    clearAllFees
} from "./fees.js";

// ========================================
// GENERAL FUNCTIONS
// ========================================

function formatPHP(amount) {
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP"
    }).format(amount);
}

// ========================================
// PAYMENT SCHEDULE DISPLAY
// ========================================

function renderPaymentSchedule(schedule) {

    if (!paymentScheduleContainer) return;

    const scheduleRows = schedule.map(item => `
        <tr>
            <td>${item.month}</td>
            <td>${formatPHP(item.payment)}</td>
            <td>${formatPHP(item.principalPaid)}</td>
            <td>${formatPHP(item.interestPaid)}</td>
            <td>${formatPHP(item.monthlyFee)}</td>
            <td>${formatPHP(item.remainingBalance)}</td>
        </tr>
    `).join("");

    paymentScheduleContainer.innerHTML = `

        <div class="results-card">

            <h3>Monthly Payment Breakdown</h3>

            <p>
                Here is the complete payment schedule
                for your latest loan calculation.
            </p>

            <div style="overflow-x: auto;">

                <table>

                    <thead>
                        <tr>
                            <th>Month</th>
                            <th>Payment</th>
                            <th>Principal</th>
                            <th>Interest</th>
                            <th>Monthly Fee</th>
                            <th>Remaining Balance</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${scheduleRows}
                    </tbody>

                </table>

            </div>

        </div>

    `;
}

// ========================================
// DASHBOARD ELEMENTS
// ========================================

const totalLoansCard = document.getElementById("totalLoansCard");
const monthlyPaymentCard = document.getElementById("monthlyPaymentCard");
const totalInterestCard = document.getElementById("totalInterestCard");
const paymentScheduleContainer =
    document.getElementById("paymentScheduleContainer");

// ========================================
// LOAN HISTORY
// ========================================

function renderLoanHistory() {

    const historyContainer =
        document.getElementById("historyContainer");

    const loans = getLoanHistory();

    totalLoansCard.textContent = loans.length;

    renderAnalytics();

    if (loans.length === 0) {
    historyContainer.innerHTML = `
        <div class="empty-state-card">

            <div class="empty-state-icon">◷</div>

            <h3>No Loan History Yet</h3>

            <p>
                Your saved loan calculations will appear here.
                Calculate your first loan to start building
                your history.
            </p>

            <a href="#calculator" class="calculate-button empty-state-button">
                Go to Loan Calculator
                <span>→</span>
            </a>

        </div>
    `;

    return;
}

    const historyRows = loans.map(loan => `
        <tr>
            <td>${loan.date}</td>
            <td>${formatPHP(loan.amount)}</td>
            <td>${loan.rate}%</td>
            <td>${loan.months} months</td>
            <td>${loan.method}</td>
            <td>${formatPHP(loan.totalRepayment)}</td>
            <td>
                <button
                    type="button"
                    class="delete-history-button"
                    data-id="${loan.id}">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");

    historyContainer.innerHTML = `
        <div style="overflow-x: auto;">
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Rate</th>
                        <th>Duration</th>
                        <th>Method</th>
                        <th>Total Repayment</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>
                    ${historyRows}
                </tbody>
            </table>
        </div>
    `;
}


// ========================================
// CLEAR LOAN HISTORY BUTTON
// ========================================

const clearHistoryButton =
    document.getElementById("clearHistoryButton");

if (clearHistoryButton) {

    clearHistoryButton.addEventListener("click", function() {

        const confirmed = confirm(
            "Are you sure you want to delete all saved loan history? This action cannot be undone."
        );

        if (!confirmed) return;

        clearLoanHistory();

        renderLoanHistory();
        renderAnalytics();

        alert("Loan history cleared successfully!");

    });

}


// ========================================
// RESET ALL FEES BUTTON
// ========================================

const resetFeesButton =
    document.getElementById("resetFeesButton");

if (resetFeesButton) {

    resetFeesButton.addEventListener("click", function() {

        const confirmed = confirm(
            "Are you sure you want to delete all custom fees? This action cannot be undone."
        );

        if (!confirmed) return;

        clearAllFees();

        renderFeeList();

        alert("All custom fees have been reset!");

    });

}


// ========================================
// LOAN CALCULATOR
// ========================================

const loanForm = document.getElementById("loanForm");

const loanAmount = document.getElementById("loanAmount");
const interestRate = document.getElementById("interestRate");
const duration = document.getElementById("duration");
const interestMethod = document.getElementById("interestMethod");

const results = document.getElementById("results");


loanForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const principal = Number(loanAmount.value);
    const annualRate = Number(interestRate.value);
    const months = Number(duration.value);

    // Validate loan information
    if (
        !Number.isFinite(principal) ||
        !Number.isFinite(annualRate) ||
        !Number.isFinite(months) ||
        principal <= 0 ||
        annualRate < 0 ||
        months <= 0 ||
        !Number.isInteger(months)
    ) {
        alert("Please enter valid loan information.");
        return;
    }

    try {

        // Get all saved custom fees
        const savedFees = getSavedFees();

        // Calculate enabled fees
        const feeSummary = calculateLoanFees(
            savedFees,
            principal,
            months
        );

        // Check that deducted fees do not exceed the loan
        if (feeSummary.deductedFees >= principal) {
            alert(
                "Your deducted fees must be less than the original loan amount."
            );
            return;
        }

        // Add financed fees to the principal
        const adjustedPrincipal =
            principal + feeSummary.financedFees;

        // Select interest method
        const selectedMethod =
            interestMethod.value.toLowerCase();

        let loanResult;
        let methodName;

        if (selectedMethod.includes("amort")) {

            loanResult = calculateAmortizedInterest(
                adjustedPrincipal,
                annualRate,
                months
            );

            methodName = "Amortized Interest";

        } else {

            loanResult = calculateFlatInterest(
                adjustedPrincipal,
                annualRate,
                months
            );

            methodName = "Flat Interest";
        }

        // Add monthly fees to the regular payment
        const monthlyPayment =
            loanResult.monthlyPayment +
            feeSummary.monthlyFeePerPayment;

        // Add all monthly fees to total repayment
        const totalRepayment =
            loanResult.totalRepayment +
            feeSummary.monthlyFees;

        const totalInterest = loanResult.totalInterest;

        // Calculate the amount actually received
        const netAmountReceived =
            principal - feeSummary.deductedFees;

        // Generate updated payment schedule
        const paymentSchedule = generatePaymentSchedule(
            principal,
            annualRate,
            months,
            selectedMethod,
            feeSummary.financedFees,
            feeSummary.monthlyFeePerPayment
        );

        // Display the generated payment schedule
        renderPaymentSchedule(paymentSchedule);

        // Save loan with its fee information
        saveLoan({
            amount: principal,
            rate: annualRate,
            months: months,
            method: methodName,

            monthlyPayment: monthlyPayment,
            totalInterest: totalInterest,
            totalRepayment: totalRepayment,

            financedPrincipal: adjustedPrincipal,
            netAmountReceived: netAmountReceived,

            fees: feeSummary
        });

        // Refresh history and analytics
        renderLoanHistory();

        // Update dashboard cards
        monthlyPaymentCard.textContent =
            formatPHP(monthlyPayment);

        totalInterestCard.textContent =
            formatPHP(totalInterest);


        // ========================================
        // DISPLAY LOAN RESULTS
        // ========================================

        const feeRows = feeSummary.fees.map(fee => `
            <tr>
                <td>${fee.name}</td>
                <td>${fee.frequency}</td>
                <td>${fee.treatment}</td>
                <td>${formatPHP(fee.calculatedAmount)}</td>
            </tr>
        `).join("");

       
results.innerHTML = `

    <div class="results-card">

        <h3>Loan Calculation Results</h3>

        <div class="loan-result-grid">

            <div class="loan-result-item">
                <span>MONTHLY PAYMENT</span>
                <strong class="highlight-value">
                    ${formatPHP(monthlyPayment)}
                </strong>
            </div>

            <div class="loan-result-item">
                <span>TOTAL INTEREST</span>
                <strong>
                    ${formatPHP(totalInterest)}
                </strong>
            </div>

            <div class="loan-result-item">
                <span>TOTAL REPAYMENT</span>
                <strong>
                    ${formatPHP(totalRepayment)}
                </strong>
            </div>

            <div class="loan-result-item">
                <span>LOAN DURATION</span>
                <strong>
                    ${months} Months
                </strong>
            </div>

        </div>

        <hr>

        <h4>Loan Details</h4>

        <div class="loan-details-list">

            <p>
                <span>Interest Method</span>
                <strong>${methodName}</strong>
            </p>

            <p>
                <span>Original Loan Amount</span>
                <strong>${formatPHP(principal)}</strong>
            </p>

            <p>
                <span>Financed Principal</span>
                <strong>${formatPHP(adjustedPrincipal)}</strong>
            </p>

            <p>
                <span>Amount Received</span>
                <strong>${formatPHP(netAmountReceived)}</strong>
            </p>

            <p>
                <span>Upfront Fees</span>
                <strong>${formatPHP(feeSummary.upfrontFees)}</strong>
            </p>

            <p>
                <span>Total Custom Fees</span>
                <strong>${formatPHP(feeSummary.totalFees)}</strong>
            </p>

        </div>

    </div>

    <div class="results-card">

        <h3>Fee Breakdown</h3>

        ${
            feeSummary.fees.length > 0
            ? `
                <div style="overflow-x: auto;">
                    <table>
                        <thead>
                            <tr>
                                <th>Fee Name</th>
                                <th>Frequency</th>
                                <th>Treatment</th>
                                <th>Amount</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${feeRows}
                        </tbody>
                    </table>
                </div>
            `
            : "<p>No custom fees applied.</p>"
        }

    </div>

`;

// Automatically scroll to loan calculation results
results.scrollIntoView({
    behavior: "smooth",
    block: "start"
});


    } catch (error) {

        alert("Calculation failed: " + error.message);

        console.error(error);

    }

});


// ========================================
// LOAN COMPARISON
// ========================================

const comparisonForm =
    document.getElementById("comparisonForm");

const comparisonResults =
    document.getElementById("comparisonResults");


comparisonForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const loanA = {
        amount: Number(document.getElementById("compareLoanAAmount").value),
        rate: Number(document.getElementById("compareLoanARate").value),
        months: Number(document.getElementById("compareLoanAMonths").value),
        method: document.getElementById("compareLoanAMethod").value
    };

    const loanB = {
        amount: Number(document.getElementById("compareLoanBAmount").value),
        rate: Number(document.getElementById("compareLoanBRate").value),
        months: Number(document.getElementById("compareLoanBMonths").value),
        method: document.getElementById("compareLoanBMethod").value
    };

    

try {

    const comparison = compareLoans(loanA, loanB);

    comparisonResults.innerHTML = `

        <div class="results-card comparison-results-card">

            <h3>Comparison Results</h3>

            <div class="comparison-grid">

                <div class="comparison-result-panel">
                    <h4>Loan A</h4>

                    <p>Original Loan:
                        <strong>${formatPHP(comparison.loanA.originalPrincipal)}</strong>
                    </p>

                    <p>Financed Principal:
                        <strong>${formatPHP(comparison.loanA.financedPrincipal)}</strong>
                    </p>

                    <p>Monthly Payment:
                        <strong>${formatPHP(comparison.loanA.monthlyPayment)}</strong>
                    </p>

                    <p>Total Interest:
                        <strong>${formatPHP(comparison.loanA.totalInterest)}</strong>
                    </p>

                    <p>Upfront Fees:
                        <strong>${formatPHP(comparison.loanA.fees.upfrontFees)}</strong>
                    </p>

                    <p>Deducted Fees:
                        <strong>${formatPHP(comparison.loanA.fees.deductedFees)}</strong>
                    </p>

                    <p>Net Amount Received:
                        <strong>${formatPHP(comparison.loanA.netAmountReceived)}</strong>
                    </p>

                    <div class="comparison-total">
                        <span>Total Repayment</span>
                        <strong>${formatPHP(comparison.loanA.totalRepayment)}</strong>
                    </div>
                </div>

                <div class="comparison-result-panel">
                    <h4>Loan B</h4>

                    <p>Original Loan:
                        <strong>${formatPHP(comparison.loanB.originalPrincipal)}</strong>
                    </p>

                    <p>Financed Principal:
                        <strong>${formatPHP(comparison.loanB.financedPrincipal)}</strong>
                    </p>

                    <p>Monthly Payment:
                        <strong>${formatPHP(comparison.loanB.monthlyPayment)}</strong>
                    </p>

                    <p>Total Interest:
                        <strong>${formatPHP(comparison.loanB.totalInterest)}</strong>
                    </p>

                    <p>Upfront Fees:
                        <strong>${formatPHP(comparison.loanB.fees.upfrontFees)}</strong>
                    </p>

                    <p>Deducted Fees:
                        <strong>${formatPHP(comparison.loanB.fees.deductedFees)}</strong>
                    </p>

                    <p>Net Amount Received:
                        <strong>${formatPHP(comparison.loanB.netAmountReceived)}</strong>
                    </p>

                    <div class="comparison-total">
                        <span>Total Repayment</span>
                        <strong>${formatPHP(comparison.loanB.totalRepayment)}</strong>
                    </div>
                </div>

            </div>

            <div class="final-comparison-panel">

                <p class="eyebrow">FINAL COMPARISON</p>

                <h3>Lower Estimated Cost</h3>

                <div class="comparison-winner">
                    ${comparison.lowerCost}
                </div>

                <p>
                    Difference in total repayment:
                    <strong>${formatPHP(comparison.difference)}</strong>
                </p>

            </div>

        </div>
        `;

    // Automatically scroll to comparison results
    comparisonResults.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

} catch (error) {
    comparisonResults.innerHTML = `
        <p class="error-message">${error.message}</p>
    `;
}

});


// ========================================
// DELETE LOAN HISTORY
// ========================================

document.getElementById("historyContainer")
    .addEventListener("click", function(event) {

        if (
            event.target.classList.contains(
                "delete-history-button"
            )
        ) {

            const loanId = Number(event.target.dataset.id);

            deleteLoan(loanId);

            renderLoanHistory();
        }

    });


// ========================================
// EXPORT LOAN RECORDS
// ========================================

const exportLoansButton =
    document.getElementById("exportLoansButton");

if (exportLoansButton) {

    exportLoansButton.addEventListener("click", function() {
        exportLoanHistory();
    });

}


// ========================================
// IMPORT LOAN RECORDS
// ========================================

const importLoansButton =
    document.getElementById("importLoansButton");

const importLoansFile =
    document.getElementById("importLoansFile");

if (importLoansButton && importLoansFile) {

    importLoansButton.addEventListener("click", async function() {

        const selectedFile = importLoansFile.files[0];

        if (!selectedFile) {
            alert("Please select a backup file first.");
            return;
        }

        try {

            const importedCount =
                await importLoanHistory(selectedFile);

            renderLoanHistory();

            if (importedCount > 0) {
                alert(
                    importedCount +
                    " loan record(s) imported successfully!"
                );
            } else {
                alert(
                    "No new records to import. They may already exist."
                );
            }

            importLoansFile.value = "";

        } catch (error) {

            alert("Import failed: " + error.message);

        }

    });

}


// ========================================
// LOAN FEE MANAGEMENT
// ========================================

const feeForm = document.getElementById("feeForm");
const feeList = document.getElementById("feeList");


// Display saved fees

function renderFeeList() {

    if (!feeList) return;

    const fees = getSavedFees();

    if (fees.length === 0) {
        feeList.innerHTML =
            "<p>No custom fees added yet.</p>";
        return;
    }

    feeList.innerHTML = fees.map(fee => `
        <div class="results-card">

            <h4>${fee.name}</h4>

            <p>
                Value:
                ${
                    fee.type === "percentage"
                    ? fee.value + "%"
                    : formatPHP(Number(fee.value))
                }
            </p>

            <p>Frequency: ${fee.frequency}</p>
            <p>How it is charged: ${fee.treatment}</p>

            <p>
                Status:
                ${fee.enabled ? "Enabled" : "Disabled"}
            </p>

            <button
                type="button"
                class="edit-fee-button"
                data-id="${fee.id}">
                Edit
            </button>

            <button
                type="button"
                class="toggle-fee-button"
                data-id="${fee.id}">
                ${fee.enabled ? "Disable" : "Enable"}
            </button>

            <button
                type="button"
                class="delete-fee-button"
                data-id="${fee.id}">
                Delete
            </button>

        </div>
    `).join("");

}


// Add a new fee

// Keep track of the fee currently being edited
let editingFeeId = null;


// ========================================
// FEE FORM SUBMISSION
// ========================================

if (feeForm) {

    feeForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const newFee = {
            name: document.getElementById("feeName").value.trim(),
            type: document.getElementById("feeType").value,
            value: Number(document.getElementById("feeValue").value),
            frequency: document.getElementById("feeFrequency").value,
            treatment: document.getElementById("feeTreatment").value
        };

        if (
            !newFee.name ||
            !Number.isFinite(newFee.value) ||
            newFee.value < 0
        ) {
            alert("Please enter a valid fee name and amount.");
            return;
        }

        try {

            if (editingFeeId !== null) {

                // Update an existing fee
                updateFee(editingFeeId, newFee);

                alert("Fee updated successfully!");

            } else {

                // Add a new fee
                addFee(newFee);

                alert("Fee added successfully!");

            }

            // Reset editing mode
            editingFeeId = null;

            feeForm.reset();

            renderFeeList();

        } catch (error) {

            alert(error.message);

        }

    });

}


// ========================================
// EDIT FEE BUTTON
// ========================================

if (feeList) {

    feeList.addEventListener("click", function(event) {

        const editButton = event.target.closest(".edit-fee-button");

        if (!editButton) return;

        const feeId = Number(editButton.dataset.id);

        const fees = getSavedFees();

        const fee = fees.find(item => item.id === feeId);

        if (!fee) return;

        // Load existing fee information into the form
        document.getElementById("feeName").value = fee.name;
        document.getElementById("feeType").value = fee.type;
        document.getElementById("feeValue").value = fee.value;
        document.getElementById("feeFrequency").value = fee.frequency;
        document.getElementById("feeTreatment").value = fee.treatment;

        // Enter editing mode
        editingFeeId = feeId;

        alert("You can now edit this fee. Save the form when finished.");

    });

}



// Enable, disable, or delete fees
if (feeList) {

    feeList.addEventListener("click", function(event) {

        const feeId = Number(event.target.dataset.id);

        if (
            event.target.classList.contains(
                "delete-fee-button"
            )
        ) {

            deleteFee(feeId);

            renderFeeList();

        }

        if (
            event.target.classList.contains(
                "toggle-fee-button"
            )
        ) {

            const fees = getSavedFees();

            const selectedFee = fees.find(
                fee => fee.id === feeId
            );

            if (selectedFee) {

                updateFee(feeId, {
                    enabled: !selectedFee.enabled
                });

                renderFeeList();

            }

        }

    });

}


// ========================================
// INITIALIZE WEBSITE
// ========================================

renderLoanHistory();
renderFeeList();


// ========================================
// SIDEBAR ACTIVE NAVIGATION
// ========================================

const navigationLinks = document.querySelectorAll(".nav-link");

const navigationSections = document.querySelectorAll(
    "#overview, #calculator, #comparison, #schedule, #history, #settings"
);

// Update active sidebar link when clicked
navigationLinks.forEach(link => {

    link.addEventListener("click", function() {

        navigationLinks.forEach(navLink => {
            navLink.classList.remove("active");
        });

        this.classList.add("active");

    });

});

// Update active sidebar link while scrolling
const mainContent = document.querySelector(".main-content");

if (mainContent) {

    mainContent.addEventListener("scroll", function() {

        let currentSection = "overview";

        navigationSections.forEach(section => {

            const sectionPosition = section.offsetTop;

            if (mainContent.scrollTop >= sectionPosition - 150) {
                currentSection = section.id;
            }

        });

        navigationLinks.forEach(link => {

            link.classList.toggle(
                "active",
                link.getAttribute("href") === "#" + currentSection
            );

        });

    });

}

// Register the Service Worker in production
if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js")
            .then((registration) => {
                console.log("Service Worker registered:", registration.scope);
            })
            .catch((error) => {
                console.error("Service Worker registration failed:", error);
            });
    });
}


// MOBILE NAVIGATION LONG-PRESS
const mobileNavLinks = document.querySelectorAll(".mobile-nav-link");

mobileNavLinks.forEach((link) => {
    let pressTimer;

    link.addEventListener("pointerdown", () => {
        pressTimer = setTimeout(() => {
            link.classList.add("show-label");
        }, 500);
    });

    const stopPress = () => {
        clearTimeout(pressTimer);
    };

    link.addEventListener("pointerup", stopPress);
    link.addEventListener("pointerleave", stopPress);
    link.addEventListener("pointercancel", stopPress);

    link.addEventListener("click", () => {
        link.classList.remove("show-label");
    });
});


// MOBILE NAVIGATION SCROLL TRACKING
const mobileSectionObserver = new IntersectionObserver(
    (entries) => {
        const visibleSections = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visibleSections.length > 0) {
            const currentSectionId = visibleSections[0].target.id;

            mobileNavLinks.forEach((link) => {
                link.classList.toggle(
                    "active",
                    link.getAttribute("href") === `#${currentSectionId}`
                );
            });
        }
    },
    {
        root: null,
        rootMargin: "-15% 0px -60% 0px",
        threshold: [0, 0.1, 0.25, 0.5]
    }
);

// Observe each section connected to a navigation icon
mobileNavLinks.forEach((link) => {
    const sectionId = link.getAttribute("href");
    const section = document.querySelector(sectionId);

    if (section) {
        mobileSectionObserver.observe(section);
    }
});
