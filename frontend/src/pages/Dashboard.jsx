import { useEffect, useState } from 'react';
import API, { deleteTransaction, updateTransaction } from '../services/api';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownLeft, DollarSign, Plus, Trash2, Edit2, Calendar, Filter } from 'lucide-react';
import TransactionModal from '../components/TransactionModal';

const Dashboard = () => {
    const [transactions, setTransactions] = useState([]);
    const [filteredTransactions, setFilteredTransactions] = useState([]);
    const [timeFilter, setTimeFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [loading, setLoading] = useState(true);

    // Enhanced Stats State
    const [stats, setStats] = useState({
        totals: { income: 0, expense: 0, balance: 0 },
        comparison: { incomeChange: 0, expenseChange: 0, incomeTrend: 'stable', expenseTrend: 'stable' },
        insights: { topCategory: { name: 'N/A', amount: 0 }, avgDailySpend: 0 }
    });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentTransaction, setCurrentTransaction] = useState(null);

    const fetchData = async () => {
        try {
            setLoading(true);
            // 1. Fetch Transactions (All) - Keep existing logic for list
            const { data: txData } = await API.get('/expense/all');
            setTransactions(txData);

            // Apply client-side filter for list view only
            applyFilter(txData, timeFilter, selectedDate, categoryFilter);

            // 2. Fetch Dynamic Stats (Server-side calculation)
            let queryDate = selectedDate;
            if (timeFilter === 'month' && !selectedDate.includes('-')) queryDate = new Date().toISOString().slice(0, 7);

            const { data: statsData } = await API.get(`/analytics/stats?filter=${timeFilter}&date=${queryDate}&category=${categoryFilter}`);
            setStats(statsData);

        } catch (error) {
            console.error("Error fetching data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [timeFilter, selectedDate, categoryFilter]);

    // Client-side filter for Transaction List ONLY
    const applyFilter = (data, tFilter, dateStr, cFilter) => {
        if (!dateStr) dateStr = new Date().toISOString().split('T')[0];
        let filtered = [...data];

        // 1. Time Filter
        if (tFilter === 'week') {
            if (dateStr.includes('W')) {
                const [year, week] = dateStr.split('-W');
                filtered = data.filter(t => {
                    const tDate = new Date(t.date);
                    const tWeek = getWeekNumber(tDate);
                    return tDate.getFullYear() == year && tWeek == week;
                });
            } else {
                const lastWeek = new Date();
                lastWeek.setDate(lastWeek.getDate() - 7);
                filtered = data.filter(t => new Date(t.date) >= lastWeek);
            }
        } else if (tFilter === 'month') {
            const parts = dateStr.split('-');
            if (parts.length >= 2) {
                const year = parseInt(parts[0]);
                const month = parseInt(parts[1]);
                filtered = data.filter(t => {
                    const date = new Date(t.date);
                    return date.getMonth() + 1 === month && date.getFullYear() === year;
                });
            }
        } else if (tFilter === 'year') {
            const year = parseInt(dateStr.split('-')[0]);
            filtered = data.filter(t => new Date(t.date).getFullYear() === year);
        }

        // 2. Category Filter
        if (cFilter && cFilter !== 'all') {
            filtered = filtered.filter(t => t.category === cFilter);
        }

        setFilteredTransactions(filtered);
    };

    function getWeekNumber(d) {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        return weekNo;
    }

    const handleAddTransaction = () => {
        setCurrentTransaction(null);
        setIsModalOpen(true);
    };

    const handleEditTransaction = (transaction) => {
        setCurrentTransaction(transaction);
        setIsModalOpen(true);
    };

    const handleDeleteTransaction = async (id) => {
        if (window.confirm("Are you sure you want to delete this transaction?")) {
            try {
                await deleteTransaction(id);
                fetchData();
            } catch (error) {
                console.error("Error deleting transaction", error);
                alert("Failed to delete transaction");
            }
        }
    };

    const handleModalSubmit = async (formData) => {
        try {
            if (currentTransaction) {
                await updateTransaction(currentTransaction._id, formData);
            } else {
                await API.post('/expense/add', formData);
            }
            fetchData();
        } catch (error) {
            console.error("Error saving transaction", error);
            alert("Failed to save transaction");
            throw error;
        }
    };

    // Pie Chart Data
    const data = [
        { name: 'Income', value: stats.totals.income },
        { name: 'Expense', value: stats.totals.expense },
    ];
    const COLORS = ['#10B981', '#EF4444'];

    if (loading) return <div className="flex justify-center items-center h-[60vh]"><div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div></div>;

    return (
        <div className="animate-fade-in-up pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 leading-tight">Financial Overview</h1>
                    <p className="text-gray-500">Manage your money efficiently.</p>
                </div>
                <div className="flex gap-4 items-center">
                    {/* Category Filter */}
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-primary-500 outline-none shadow-sm min-w-[120px]"
                    >
                        <option value="all">All Categories</option>
                        {[...new Set(transactions.map(t => t.category))].sort().map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>

                    {/* Time Filter Controls */}
                    <div className="flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm">
                        {['all', 'year', 'month', 'week'].map((filter) => (
                            <button
                                key={filter}
                                onClick={() => {
                                    setTimeFilter(filter);
                                    const now = new Date();
                                    if (filter === 'month') setSelectedDate(now.toISOString().slice(0, 7));
                                    if (filter === 'week') setSelectedDate(`${now.getFullYear()}-W${String(getWeekNumber(now)).padStart(2, '0')}`);
                                    if (filter === 'year') setSelectedDate(String(now.getFullYear()));
                                }}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition capitalize ${timeFilter === filter
                                    ? 'bg-primary-100 text-primary-700 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                    }`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>

                    {/* Date Pickers */}
                    {timeFilter === 'month' && (
                        <div className="flex gap-2">
                            <select
                                value={parseInt(selectedDate.split('-')[1])}
                                onChange={(e) => {
                                    const year = selectedDate.split('-')[0];
                                    const month = String(e.target.value).padStart(2, '0');
                                    setSelectedDate(`${year}-${month}`);
                                }}
                                className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
                            >
                                {Array.from({ length: 12 }, (_, i) => (
                                    <option key={i + 1} value={i + 1}>
                                        {new Date(0, i).toLocaleString('default', { month: 'long' })}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={selectedDate.split('-')[0]}
                                onChange={(e) => {
                                    const month = selectedDate.split('-')[1] || '01';
                                    setSelectedDate(`${e.target.value}-${month}`);
                                }}
                                className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
                            >
                                {[...new Set(transactions.map(t => new Date(t.date).getFullYear()))]
                                    .sort((a, b) => b - a)
                                    .map(y => <option key={y} value={y}>{y}</option>)
                                }
                                {/* Fallback if no transactions yet */}
                                {transactions.length === 0 && <option value={new Date().getFullYear()}>{new Date().getFullYear()}</option>}
                            </select>
                        </div>
                    )}
                    {timeFilter === 'week' && (
                        <input
                            type="week"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
                        />
                    )}
                    {timeFilter === 'year' && (
                        <select
                            value={timeFilter === 'year' ? selectedDate : 'all'}
                            onChange={(e) => {
                                if (e.target.value === 'all') {
                                    setTimeFilter('all');
                                    setSelectedDate(new Date().toISOString().split('T')[0]);
                                } else {
                                    setTimeFilter('year');
                                    setSelectedDate(e.target.value);
                                }
                            }}
                            className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
                        >
                            <option value="all">All Years</option>
                            {[...new Set(transactions.map(t => new Date(t.date).getFullYear()))]
                                .sort((a, b) => b - a)
                                .map(y => <option key={y} value={y}>{y}</option>)
                            }
                            {/* Fallback if no transactions yet */}
                            {transactions.length === 0 && <option value={new Date().getFullYear()}>{new Date().getFullYear()}</option>}
                        </select>
                    )}

                    <button
                        onClick={handleAddTransaction}
                        className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-primary-500/30 flex items-center gap-2 transition hover:-translate-y-1"
                    >
                        <Plus size={20} /> Add New
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Balance */}
                <div className="bg-gradient-to-br from-gray-900 to-gray-800 p-6 rounded-2xl shadow-xl text-white relative overflow-hidden card-hover group">
                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-4 opacity-80">
                            <div className="p-2 bg-white/10 rounded-lg"><Wallet size={20} /></div>
                            <span className="font-medium">Total Balance</span>
                        </div>
                        <h2 className="text-4xl font-bold mb-2 tracking-tight">₹{stats.totals.balance.toLocaleString()}</h2>
                        <div className="flex items-center gap-2 text-sm opacity-80">
                            <span className="bg-white/20 px-2 py-1 rounded text-xs font-mono">INR</span>
                            <span>Available Funds</span>
                        </div>
                    </div>
                </div>

                {/* Income */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 card-hover group">
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 text-green-600 rounded-lg group-hover:bg-green-600 group-hover:text-white transition"><TrendingUp size={20} /></div>
                            <span className="text-gray-500 font-medium">Income</span>
                        </div>
                        {timeFilter !== 'all' && (
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${stats.comparison.incomeTrend === 'up' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                                {stats.comparison.incomeChange > 0 ? '+' : ''}{stats.comparison.incomeChange}%
                            </span>
                        )}
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900 mb-1">₹{stats.totals.income.toLocaleString()}</h2>
                    <p className="text-gray-400 text-sm">Earnings ({timeFilter})</p>
                </div>

                {/* Expense */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 card-hover group">
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-100 text-red-600 rounded-lg group-hover:bg-red-600 group-hover:text-white transition"><TrendingDown size={20} /></div>
                            <span className="text-gray-500 font-medium">Expense</span>
                        </div>
                        {timeFilter !== 'all' && (
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${stats.comparison.expenseTrend === 'down' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                                {stats.comparison.expenseChange > 0 ? '+' : ''}{stats.comparison.expenseChange}%
                            </span>
                        )}
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900 mb-1">₹{stats.totals.expense.toLocaleString()}</h2>
                    <p className="text-gray-400 text-sm">Spending ({timeFilter})</p>
                </div>
            </div>

            {/* Quick Insights Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-blue-50 p-4 rounded-xl flex items-center justify-between border border-blue-100">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><DollarSign size={18} /></div>
                        <div>
                            <p className="text-xs text-blue-500 font-bold uppercase tracking-wider">Top Category</p>
                            <p className="text-blue-900 font-bold">{stats.insights.topCategory.name}</p>
                        </div>
                    </div>
                    <p className="text-blue-700 font-medium">₹{stats.insights.topCategory.amount.toLocaleString()}</p>
                </div>

                <div className="bg-purple-50 p-4 rounded-xl flex items-center justify-between border border-purple-100">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><Calendar size={18} /></div>
                        <div>
                            <p className="text-xs text-purple-500 font-bold uppercase tracking-wider">Daily Avg</p>
                            <p className="text-purple-900 font-bold">~₹{stats.insights.avgDailySpend.toLocaleString()}/day</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column - Charts */}
                <div className="lg:col-span-1 space-y-8">
                    {/* Pie Chart */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2"><PieChart size={18} className="text-primary-500" /> Cash Flow</h3>
                        <div className="h-64 flex items-center justify-center relative">
                            {stats.totals.income === 0 && stats.totals.expense === 0 ? (
                                <div className="flex flex-col items-center justify-center text-gray-400">
                                    <PieChart size={48} className="mb-2 opacity-20" />
                                    <p>No data available</p>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={data}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                            stroke="none"
                                        >
                                            {data.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                            itemStyle={{ fontWeight: 'bold' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                        <div className="flex justify-center gap-6 mt-2">
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                                <span className="text-sm font-medium text-gray-600">Income</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                                <span className="text-sm font-medium text-gray-600">Expense</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column - Transactions */}
                <div className="lg:col-span-2">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><Calendar size={18} className="text-primary-500" /> Recent Activity</h3>
                            <div className="flex gap-2">
                                <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-primary-600 transition"><Filter size={18} /></button>
                                <button className="text-primary-600 text-sm font-medium hover:bg-primary-50 px-3 py-1.5 rounded-lg transition">View All</button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar max-h-[500px]">
                            {filteredTransactions.length === 0 ? (
                                <div className="text-center py-20 text-gray-400 flex flex-col items-center">
                                    <div className="bg-gray-50 p-4 rounded-full mb-4">
                                        <DollarSign className="w-8 h-8 opacity-40" />
                                    </div>
                                    <p className="font-medium">No transactions found</p>
                                    <p className="text-sm opacity-70">Try changing filter or add new</p>
                                </div>
                            ) : (
                                filteredTransactions.map(t => (
                                    <div key={t._id} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl hover:bg-white hover:shadow-md transition group border border-transparent hover:border-gray-100">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold shadow-sm ${t.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                                                }`}>
                                                {t.category.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-800 group-hover:text-primary-600 transition">{t.description}</p>
                                                <p className="text-xs text-gray-500 font-medium flex items-center gap-1">
                                                    {new Date(t.date).toLocaleDateString()} • <span className="bg-gray-200 px-1.5 py-0.5 rounded text-[10px] text-gray-600">{t.category}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-6">
                                            <span className={`font-bold text-lg ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                                {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString()}
                                            </span>

                                            {/* Action Buttons */}
                                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => handleEditTransaction(t)}
                                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition"
                                                    title="Edit"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteTransaction(t._id)}
                                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <TransactionModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleModalSubmit}
                initialData={currentTransaction}
            />
        </div>
    );
};

export default Dashboard;
