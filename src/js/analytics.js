import { getLoanHistory } from "./history.js";

// Format numbers as Philippine peso
function formatPHP(amount) {
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP"
    }).format(amount);
}

// Display payment analytics
export function renderAnalytics() {

    // Get the HTML containers
    const summaryContainer = document.getElementById("analyticsSummary");
    const chartContainer = document.getElementById("loanAnalyticsChart");

    // Get saved loans
    const loans = getLoanHistory();

    // Check if there are saved loans
    if (loans.length === 0) {
        summaryContainer.innerHTML = `
            <p>No saved loan records yet.</p>
        `;

        chartContainer.innerHTML = `
            <p>Calculate and save a loan to see your chart.</p>
        `;

        return;
    }

    // Calculate the total values
    const totalBorrowed = loans.reduce(
        (total, loan) => total + Number(loan.amount || 0),
        0
    );

    const totalInterest = loans.reduce(
        (total, loan) => total + Number(loan.totalInterest || 0),
        0
    );

    const totalRepayment = loans.reduce(
        (total, loan) => total + Number(loan.totalRepayment || 0),
        0
    );

    // Display analytics summary
    summaryContainer.innerHTML = `
        <div class="analytics-summary-grid">

            <div class="analytics-summary-card">
                <h3>Saved Loans</h3>
                <p>${loans.length}</p>
            </div>

            <div class="analytics-summary-card">
                <h3>Total Borrowed</h3>
                <p>${formatPHP(totalBorrowed)}</p>
            </div>

            <div class="analytics-summary-card">
                <h3>Total Interest</h3>
                <p>${formatPHP(totalInterest)}</p>
            </div>

            <div class="analytics-summary-card">
                <h3>Total Repayment</h3>
                <p>${formatPHP(totalRepayment)}</p>
            </div>

        </div>
    `;

    // Find the highest repayment for chart scaling
    const highestRepayment = Math.max(
        ...loans.map(loan => Number(loan.totalRepayment || 0))
    );

    // Create chart rows
    const chartRows = loans.map((loan, index) => {

        const amount = Number(loan.amount || 0);
        const repayment = Number(loan.totalRepayment || 0);

        const amountWidth = highestRepayment > 0
            ? (amount / highestRepayment) * 100
            : 0;

        const repaymentWidth = highestRepayment > 0
            ? (repayment / highestRepayment) * 100
            : 0;

        return `
            <div class="analytics-loan-row">

                <h4>Loan ${index + 1}</h4>

                <p>Borrowed: ${formatPHP(amount)}</p>

                <div class="analytics-bar-background">
                    <div
                        class="analytics-bar borrowed-bar"
                        style="width: ${amountWidth}%;">
                    </div>
                </div>

                <p>Total Repayment: ${formatPHP(repayment)}</p>

                <div class="analytics-bar-background">
                    <div
                        class="analytics-bar repayment-bar"
                        style="width: ${repaymentWidth}%;">
                    </div>
                </div>

            </div>
        `;
    }).join("");

    // Display the chart
    chartContainer.innerHTML = chartRows;
}
