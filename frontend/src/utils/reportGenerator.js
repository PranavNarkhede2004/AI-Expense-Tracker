import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generatePDF = (stats, transactions, dateRange) => {
    const doc = new jsPDF();

    // 1. Header
    doc.setFontSize(22);
    doc.setTextColor(40, 40, 40);
    doc.text('ExpenseAI - Financial Report', 14, 20);

    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Period: ${dateRange.start.toLocaleDateString()} - ${dateRange.end.toLocaleDateString()}`, 14, 30);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 36);

    // 2. Financial Summary
    doc.setDrawColor(200);
    doc.line(14, 45, 196, 45);

    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Financial Summary', 14, 55);

    // Summary Cards (Simple Text Layout for now)
    const startY = 65;
    doc.setFontSize(12);

    // Income
    doc.setTextColor(22, 163, 74); // Green
    doc.text(`Total Income: ₹${stats.income.toLocaleString()}`, 14, startY);

    // Expense
    doc.setTextColor(220, 38, 38); // Red
    doc.text(`Total Expense: ₹${stats.expense.toLocaleString()}`, 80, startY);

    // Balance
    doc.setTextColor(37, 99, 235); // Blue
    doc.text(`Net Balance: ₹${stats.balance.toLocaleString()}`, 150, startY);

    // 3. Transactions Table
    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.text('Transaction History', 14, startY + 20);

    const tableColumn = ["Date", "Description", "Category", "Type", "Amount"];
    const tableRows = [];

    transactions.forEach(ticket => {
        const ticketData = [
            new Date(ticket.date).toLocaleDateString(),
            ticket.text,
            ticket.category,
            ticket.type.toUpperCase(),
            `₹${ticket.amount.toLocaleString()}`
        ];
        tableRows.push(ticketData);
    });

    doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: startY + 25,
        theme: 'grid',
        styles: { fontSize: 10, cellPadding: 3 },
        headStyles: { fillColor: [79, 70, 229] }, // Primary-600 color
        alternateRowStyles: { fillColor: [249, 250, 251] }
    });

    // 4. Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.setTextColor(150);
        doc.text(`Page ${i} of ${pageCount}`, 196, 285, { align: 'right' });
    }

    doc.save(`Expense_Report_${dateRange.start.toISOString().split('T')[0]}.pdf`);
};
