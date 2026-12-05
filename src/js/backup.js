import { getLoanHistory } from "./history.js";

// ========================================
// EXPORT LOAN RECORDS
// ========================================

export function exportLoanHistory() {
    const loans = getLoanHistory();

    if (loans.length === 0) {
        alert("There are no loan records to export.");
        return;
    }

    const backupData = JSON.stringify(loans, null, 4);

    const file = new Blob([backupData], {
        type: "application/json"
    });

    const downloadLink = document.createElement("a");
    const fileURL = URL.createObjectURL(file);

    downloadLink.href = fileURL;
    downloadLink.download = "EuLoanEstimate_Backup.json";

    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    URL.revokeObjectURL(fileURL);

    alert("Your loan records have been exported successfully!");
}


// ========================================
// IMPORT LOAN RECORDS
// ========================================

export async function importLoanHistory(file) {
    if (!file) {
        throw new Error("Please select a backup file.");
    }

    const fileText = await file.text();
    const importedLoans = JSON.parse(fileText);

    // Check if the backup contains an array
    if (!Array.isArray(importedLoans)) {
        throw new Error("Invalid backup file format.");
    }

    // Check the information in every loan record
    const validLoans = importedLoans.every(loan =>
        loan &&
        Number.isFinite(Number(loan.amount)) &&
        Number.isFinite(Number(loan.rate)) &&
        Number.isInteger(Number(loan.months)) &&
        Number(loan.months) > 0 &&
        typeof loan.method === "string" &&
        Number.isFinite(Number(loan.totalRepayment))
    );

    if (!validLoans) {
        throw new Error("The backup contains invalid loan records.");
    }

    // Get existing records
    const existingLoans = getLoanHistory();

    // Identify records that are not already saved
    const existingIds = new Set(
        existingLoans.map(loan => String(loan.id))
    );

    const newLoans = importedLoans.filter(loan =>
        loan.id != null &&
        !existingIds.has(String(loan.id))
    );

    // Keep existing records and add new ones
    const updatedLoans = [
        ...existingLoans,
        ...newLoans
    ];

    localStorage.setItem(
        "euLoanHistory",
        JSON.stringify(updatedLoans)
    );

    return newLoans.length;
}
