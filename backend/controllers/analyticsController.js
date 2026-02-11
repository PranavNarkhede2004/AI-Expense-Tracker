const Transaction = require('../models/Transaction');

// @desc    Get monthly spending data for charts
// @route   GET /api/analytics/monthly
// @access  Private
const getMonthlyAnalytics = async (req, res) => {
    try {
        const userId = req.user.id;

        const monthlyData = await Transaction.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(userId) } },
            {
                $group: {
                    _id: {
                        month: { $month: "$date" },
                        year: { $year: "$date" },
                        type: "$type",
                        category: "$category"
                    },
                    total: { $sum: "$amount" }
                }
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } }
        ]);

        // Process data in JS to format it for frontend charts
        // Format: { "YYYY-MM": { income: 0, expense: 0, savings: 0, topCategory: "" } }
        const processed = {};

        monthlyData.forEach(item => {
            const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
            if (!processed[key]) {
                processed[key] = { month: key, income: 0, expense: 0, savings: 0, categories: {} };
            }

            if (item._id.type === 'income') {
                processed[key].income += item.total;
            } else {
                processed[key].expense += item.total;
                // Track category spending
                if (!processed[key].categories[item._id.category]) processed[key].categories[item._id.category] = 0;
                processed[key].categories[item._id.category] += item.total;
            }
        });

        // Finalize savings and top category
        const result = Object.values(processed).map(m => {
            m.savings = m.income - m.expense;

            // Find top category
            let maxCatStr = "N/A";
            let maxCatVal = 0;
            for (const [cat, val] of Object.entries(m.categories)) {
                if (val > maxCatVal) {
                    maxCatVal = val;
                    maxCatStr = cat;
                }
            }
            m.topCategory = maxCatStr;
            delete m.categories; // Cleanup
            return m;
        });

        res.status(200).json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get detailed financial report for all periods
// @route   GET /api/analytics/report
// @access  Private
const getFinancialReport = async (req, res) => {
    try {
        const userId = req.user.id;
        const now = new Date();

        // Helper to calculate stats from a transaction list
        const calculateStats = (txs) => {
            if (!txs.length) return {
                totalIncome: 0, totalExpense: 0, netBalance: 0, avgDailySpending: 0,
                highestCategory: { name: 'N/A', amount: 0 }, trend: 'Stable'
            };

            const totalIncome = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
            const totalExpense = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
            const netBalance = totalIncome - totalExpense;

            // Highest Category
            const catMap = {};
            txs.filter(t => t.type === 'expense').forEach(t => {
                catMap[t.category] = (catMap[t.category] || 0) + t.amount;
            });
            let maxCat = { name: 'N/A', amount: 0 };
            for (const [name, amount] of Object.entries(catMap)) {
                if (amount > maxCat.amount) maxCat = { name, amount };
            }

            return {
                totalIncome,
                totalExpense,
                netBalance,
                highestCategory: maxCat
            };
        };

        const allTransactions = await Transaction.find({ userId }).sort({ date: -1 });

        // 1. All Time
        const allTime = calculateStats(allTransactions);
        // Avg Daily (Approx since start)
        const firstDate = allTransactions.length ? new Date(allTransactions[allTransactions.length - 1].date) : new Date();
        const daysDiff = Math.max(1, Math.ceil((now - firstDate) / (1000 * 60 * 60 * 24)));
        allTime.avgDailySpending = Math.round(allTime.totalExpense / daysDiff);
        allTime.trend = "Stable"; // Base

        // 2. Yearly (Current Year)
        const yearTransactions = allTransactions.filter(t => new Date(t.date).getFullYear() === now.getFullYear());
        const yearly = calculateStats(yearTransactions);
        yearly.avgDailySpending = Math.round(yearly.totalExpense / (monthDiff(new Date(now.getFullYear(), 0, 1), now) * 30 || 1)); // Approx
        // Trend vs Last Year
        const lastYearTxs = allTransactions.filter(t => new Date(t.date).getFullYear() === now.getFullYear() - 1);
        const lastYearExpense = lastYearTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        yearly.trend = getTrend(yearly.totalExpense, lastYearExpense);

        // 3. Monthly (Current Month)
        const monthTransactions = yearTransactions.filter(t => new Date(t.date).getMonth() === now.getMonth());
        const monthly = calculateStats(monthTransactions);
        monthly.avgDailySpending = Math.round(monthly.totalExpense / now.getDate());
        // Trend vs Last Month
        const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthTxs = allTransactions.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === lastMonthDate.getMonth() && d.getFullYear() === lastMonthDate.getFullYear();
        });
        const lastMonthExpense = lastMonthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        monthly.trend = getTrend(monthly.totalExpense, lastMonthExpense);

        // 4. Weekly (Current Week)
        const weekTransactions = allTransactions.filter(t => isSameWeek(new Date(t.date), now));
        const weekly = calculateStats(weekTransactions);
        weekly.avgDailySpending = Math.round(weekly.totalExpense / (now.getDay() + 1)); // Days so far
        // Trend vs Last Week
        const lastWeekDate = new Date(now);
        lastWeekDate.setDate(now.getDate() - 7);
        const lastWeekTxs = allTransactions.filter(t => isSameWeek(new Date(t.date), lastWeekDate));
        const lastWeekExpense = lastWeekTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        weekly.trend = getTrend(weekly.totalExpense, lastWeekExpense);


        res.status(200).json({
            weekly,
            monthly,
            yearly,
            allTime
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// Helpers
function getTrend(current, previous) {
    if (previous === 0) return "Stable";
    const diff = current - previous; // If current is partial year vs full last year this is bad, but for similar periods ok.
    // Ideally we compare averages.
    if (diff > previous * 0.1) return "Increasing";
    if (diff < -previous * 0.1) return "Decreasing";
    return "Stable";
}

function monthDiff(d1, d2) {
    var months;
    months = (d2.getFullYear() - d1.getFullYear()) * 12;
    months -= d1.getMonth();
    months += d2.getMonth();
    return months <= 0 ? 0 : months;
}

function isSameWeek(d1, d2) {
    const startOfWeek = (d) => {
        const date = new Date(d);
        const day = date.getDay() || 7;
        if (day !== 1) date.setHours(-24 * (day - 1));
        date.setHours(0, 0, 0, 0);
        return date;
    }
    return startOfWeek(d1).getTime() === startOfWeek(d2).getTime();
}

// @desc    Get category-wise spending
// @route   GET /api/analytics/category
// @access  Private
const getCategoryAnalytics = async (req, res) => {
    try {
        const userId = req.user.id;

        const categoryData = await Transaction.aggregate([
            {
                $match: {
                    userId: new mongoose.Types.ObjectId(userId),
                    type: 'expense'
                }
            },
            {
                $group: {
                    _id: "$category",
                    total: { $sum: "$amount" }
                }
            }
        ]);

        res.status(200).json(categoryData);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

const mongoose = require('mongoose');

// @desc    Get stats for a specific range with comparison
// @route   GET /api/analytics/stats
// @access  Private
const getRangeStats = async (req, res) => {
    try {
        const userId = req.user.id;
        const { filter, date, category } = req.query; // 'week', 'month', 'year', 'all' | date: YYYY-MM-DD | category

        // 1. Determine Current Range Dates
        let startDate, endDate;
        let prevStartDate, prevEndDate;

        const refDate = date ? new Date(date) : new Date();

        if (filter === 'week') {
            // Week logic: Handle "YYYY-Www" format if passed, else assume standard date object
            // If date is "2026-W05" we need parsing. 
            // Simplified: Front end sends ISO date of a day in that week, or we parse.
            // Let's assume frontend sends a valid date string in that week.
            const current = new Date(refDate);
            const day = current.getDay() || 7; // Get current day number, converting Sun. to 7
            if (day !== 1) current.setHours(-24 * (day - 1));

            startDate = new Date(current);
            startDate.setHours(0, 0, 0, 0);

            endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 6);
            endDate.setHours(23, 59, 59, 999);

            prevStartDate = new Date(startDate);
            prevStartDate.setDate(prevStartDate.getDate() - 7);

            prevEndDate = new Date(endDate);
            prevEndDate.setDate(prevEndDate.getDate() - 7);

        } else if (filter === 'month') {
            // Month logic
            let year, month;
            // Robust parsing for YYYY-MM to avoid UTC timezone shifts
            if (date && date.match(/^\d{4}-\d{2}$/)) {
                const parts = date.split('-').map(Number);
                year = parts[0];
                month = parts[1] - 1; // JS months are 0-indexed
            } else {
                // Fallback for standard date object or other formats
                const d = new Date(date || new Date());
                year = d.getFullYear();
                month = d.getMonth();
            }

            startDate = new Date(year, month, 1);
            endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);

            prevStartDate = new Date(year, month - 1, 1);
            prevEndDate = new Date(year, month, 0, 23, 59, 59, 999);

        } else if (filter === 'year') {
            const year = refDate.getFullYear();

            startDate = new Date(year, 0, 1);
            endDate = new Date(year, 11, 31, 23, 59, 59, 999);

            prevStartDate = new Date(year - 1, 0, 1);
            prevEndDate = new Date(year - 1, 11, 31, 23, 59, 59, 999);

        } else {
            // All Time - no comparison really valid for "all vs all", maybe compare vs nothing?
            // Or compare this year vs last year as default?
            // Let's treat 'all' as "This Year vs Last Year" for trends, but totals are All Time.
            startDate = new Date(0); // Beginning
            endDate = new Date(); // Now

            // No valid previous period for "All Time"
            prevStartDate = null;
            prevEndDate = null;
        }

        // 2. Helper to fetch and sum
        const getStats = async (start, end) => {
            if (!start || !end) return { income: 0, expense: 0, balance: 0, count: 0, txs: [] };

            const query = {
                userId,
                date: { $gte: start, $lte: end }
            };

            if (category && category !== 'all') {
                query.category = category;
            }

            const txs = await Transaction.find(query);

            const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
            const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

            return {
                income,
                expense,
                balance: income - expense,
                count: txs.length,
                txs
            };
        };

        const currentStats = await getStats(startDate, endDate);
        const prevStats = await getStats(prevStartDate, prevEndDate);

        // 3. Comparisons
        const getPercentageChange = (curr, prev) => {
            if (prev === 0) return curr > 0 ? 100 : 0;
            return Math.round(((curr - prev) / prev) * 100);
        };

        const incomeChange = getPercentageChange(currentStats.income, prevStats.income);
        const expenseChange = getPercentageChange(currentStats.expense, prevStats.expense);

        // 4. Analysis
        // Top Category
        const catMap = {};
        currentStats.txs.filter(t => t.type === 'expense').forEach(t => {
            catMap[t.category] = (catMap[t.category] || 0) + t.amount;
        });

        let topCategory = { name: 'None', amount: 0 };
        for (const [cat, amt] of Object.entries(catMap)) {
            if (amt > topCategory.amount) topCategory = { name: cat, amount: amt };
        }

        // Avg Daily Spend
        let days = 1;
        if (filter === 'week') days = 7;
        if (filter === 'month') days = endDate.getDate(); // Days in month
        if (filter === 'year') days = (endDate - startDate) / (1000 * 60 * 60 * 24); // Days in year approx
        if (filter === 'all') days = Math.max(1, (new Date() - startDate) / (1000 * 60 * 60 * 24)); // Days since start

        // Refine days: If "current" period is incomplete (e.g. today is 10th), avg should be / 10? 
        // Or / total days in month? Standard is usually "total days" for budgeting ("you have X left"), 
        // but for "spending speed" it is "days so far". 
        // Let's use "days allowed" for average? No, "Daily Spend" usually means "per day SO FAR" or "per day TOTAL".
        // Let's stick to "Amount / Days in Period" for a period-end view, or "Amount / Days Elapsed" for current.
        // Simplified: Days in Period (e.g. 30 for month)

        const avgDaily = Math.round(currentStats.expense / Math.max(1, days));


        res.status(200).json({
            range: { start: startDate, end: endDate },
            totals: {
                income: currentStats.income,
                expense: currentStats.expense,
                balance: currentStats.balance
            },
            comparison: {
                incomeChange,
                expenseChange,
                incomeTrend: incomeChange > 0 ? 'up' : (incomeChange < 0 ? 'down' : 'stable'),
                expenseTrend: expenseChange > 0 ? 'up' : (expenseChange < 0 ? 'down' : 'stable')
            },
            insights: {
                topCategory,
                avgDailySpend: avgDaily
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getMonthlyAnalytics,
    getCategoryAnalytics,
    getFinancialReport,
    getRangeStats
};
