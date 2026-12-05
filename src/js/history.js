// The name used to store loan records in the browser
const STORAGE_KEY = "euLoanHistory";


// Get all saved loan records
export function getLoanHistory() {

    const savedLoans = localStorage.getItem(STORAGE_KEY);

    // If there are no saved records, return an empty array
    if (!savedLoans) {
        return [];
    }

    // Convert the saved text into JavaScript data
    try {
        return JSON.parse(savedLoans);
    } catch (error) {
        console.error("Could not read loan history:", error);
        return [];
    }
}


// Save a new loan record
export function saveLoan(loan) {

    const loans = getLoanHistory();

    // Add a unique ID and date to the loan
    const newLoan = {
        id: Date.now(),
        date: new Date().toLocaleString(),
        ...loan
    };

    // Add the new loan to the existing records
    loans.push(newLoan);

    // Convert the records into text and save them
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loans));
}


// Delete a saved loan record
export function deleteLoan(id) {

    const loans = getLoanHistory();

    const updatedLoans = loans.filter(loan => loan.id !== id);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedLoans));
}



// ========================================
// CLEAR ALL LOAN HISTORY
// ========================================

export function clearLoanHistory() {

    localStorage.removeItem(STORAGE_KEY);

}
