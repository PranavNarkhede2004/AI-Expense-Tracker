const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Transaction = require('./models/Transaction');

dotenv.config();

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected for Seeding'))
    .catch(err => {
        console.error(err);
        process.exit(1);
    });

const seedData = async () => {
    try {
        // 1. Find or Create User
        let user = await User.findOne({ email: 'test@gmail.com' });

        if (!user) {
            console.log('Creating test user...');
            user = await User.create({
                name: 'Test User',
                email: 'test@gmail.com',
                password: 'password123'
            });
        }

        console.log(`Seeding data for user: ${user.name} (${user.email})`);

        // 2. Clear existing transactions
        await Transaction.deleteMany({ userId: user._id });
        console.log('Cleared existing transactions.');

        // 3. Generate Transactions (Aug 2025 - Jan 2026)
        const transactions = [];
        const startDate = new Date('2025-08-01');
        const endDate = new Date('2026-01-31');

        // Base values (Trend: Income increases, Expenses stabilize)
        let baseSalary = 45000;
        let baseRent = 12000;

        for (let d = new Date(startDate); d <= endDate; d.setMonth(d.getMonth() + 1)) {
            const year = d.getFullYear();
            const month = d.getMonth();
            const daysInMonth = new Date(year, month + 1, 0).getDate();

            console.log(`Generating for ${d.toLocaleString('default', { month: 'long' })} ${year}...`);

            // --- Income (Gradual Increase) ---
            transactions.push({
                userId: user._id,
                description: 'Monthly Salary',
                amount: baseSalary + (month * 500), // Salary increases slightly
                category: 'Salary',
                type: 'income',
                date: new Date(year, month, 1)
            });

            // Occasional Freelance
            if (month % 2 === 0) {
                transactions.push({
                    userId: user._id,
                    description: 'Freelance Project',
                    amount: 5000 + Math.random() * 2000,
                    category: 'Freelance',
                    type: 'income',
                    date: new Date(year, month, 15)
                });
            }

            // --- Expenses ---
            // 1. Rent (Fixed)
            transactions.push({
                userId: user._id,
                description: 'Apartment Rent',
                amount: baseRent,
                category: 'Rent',
                type: 'expense',
                date: new Date(year, month, 5)
            });

            // 2. Variable Expenses (simulating habits)
            const expensePatterns = [
                { cat: 'Food', base: 6000, variance: 1000, desc: 'Groceries & Dining' },
                { cat: 'Transport', base: 3000, variance: 500, desc: 'Commute' },
                { cat: 'Shopping', base: 5000, variance: 2000, desc: 'Online Purchases' }, // High variance
                { cat: 'Entertainment', base: 2000, variance: 500, desc: 'Movies/Events' },
                { cat: 'Bill', base: 1500, variance: 200, desc: 'Utilities' },
            ];

            expensePatterns.forEach(p => {
                // Determine number of transactions for this category (spread out data)
                const numTx = Math.floor(Math.random() * 3) + 2; // 2-4 transactions per category

                for (let i = 0; i < numTx; i++) {
                    let amount = (p.base / numTx) + (Math.random() * p.variance) - (p.variance / 2);
                    // Anomaly: December (month 11) High Shopping
                    if (month === 11 && p.cat === 'Shopping') amount *= 2;

                    transactions.push({
                        userId: user._id,
                        description: p.desc,
                        amount: Math.round(amount),
                        category: p.cat,
                        type: 'expense',
                        date: new Date(year, month, Math.floor(Math.random() * 25) + 1)
                    });
                }
            });
        }

        // 4. Insert All
        await Transaction.insertMany(transactions);
        console.log(`Successfully seeded ${transactions.length} transactions!`);

        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seedData();
