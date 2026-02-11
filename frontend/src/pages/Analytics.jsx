import { useEffect, useState } from 'react';
import API from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Line } from 'recharts';
import { Calendar, DollarSign, TrendingUp, TrendingDown, Activity, Award } from 'lucide-react';
import { jsPDF } from "jspdf";
import "jspdf-autotable";

const Analytics = () => {
    const [monthlyData, setMonthlyData] = useState([]);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchAnalytics = async () => {
        try {
            const resMonthly = await API.get('/analytics/monthly');
            setMonthlyData(resMonthly.data);

            const resReport = await API.get('/analytics/report');
            setReport(resReport.data);
        } catch (error) {
            console.error("Error fetching analytics", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const downloadPDF = () => {
        const doc = new jsPDF();
        doc.text("Monthly Expense Report", 14, 16);

        const tableColumn = ["Month", "Income", "Expense", "Savings", "Top Category"];
        const tableRows = monthlyData.map(m => [
            m.month,
            `$${m.income}`,
            `$${m.expense}`,
            `$${m.savings}`,
            m.topCategory
        ]);

        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 20
        });

        doc.save("monthly_report.pdf");
    };

    if (loading) return <div className="flex justify-center items-center h-[60vh]"><div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div></div>;

    const FinancialCard = ({ title, data, icon: Icon, color }) => (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
            <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-lg ${color} text-white`}>
                    <Icon size={20} />
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${data.trend === 'Increasing' ? 'bg-red-50 text-red-600' :
                    data.trend === 'Decreasing' ? 'bg-green-50 text-green-600' :
                        'bg-gray-50 text-gray-600'
                    }`}>
                    {data.trend}
                </span>
            </div>
            <h3 className="text-gray-500 font-medium text-sm mb-1">{title}</h3>
            <div className="space-y-4">
                <div>
                    <p className="text-2xl font-bold text-gray-900">₹{data.totalExpense.toLocaleString()}</p>
                    <p className="text-xs text-gray-400">Total Expense</p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
                    <div>
                        <p className="text-xs text-gray-500 mb-1">Net Balance</p>
                        <p className={`font-semibold ${data.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {data.netBalance >= 0 ? '+' : ''}₹{data.netBalance.toLocaleString()}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">Daily Avg</p>
                        <p className="font-semibold text-gray-800">₹{data.avgDailySpending}</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg">
                    <Award size={14} className="text-primary-500" />
                    <p className="text-xs text-gray-600 truncate">
                        Top: <span className="font-bold">{data.highestCategory.name}</span> (₹{data.highestCategory.amount.toLocaleString()})
                    </p>
                </div>
            </div>
        </div>
    );

    return (
        <div className="animate-fade-in-up pb-20">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 leading-tight">Financial Reports</h1>
                    <p className="text-gray-500">Deep dive into your spending habits.</p>
                </div>
                <button
                    onClick={downloadPDF}
                    className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl font-medium transition shadow-sm"
                >
                    <Calendar size={18} /> Download Report
                </button>
            </div>

            {/* Financial Summary Cards */}
            {report && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                    <FinancialCard title="This Week" data={report.weekly} icon={Activity} color="bg-blue-500" />
                    <FinancialCard title="This Month" data={report.monthly} icon={Calendar} color="bg-purple-500" />
                    <FinancialCard title="This Year" data={report.yearly} icon={TrendingUp} color="bg-indigo-500" />
                    <FinancialCard title="All Time" data={report.allTime} icon={DollarSign} color="bg-emerald-500" />
                </div>
            )}

            {/* Charts Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8">
                <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <TrendingUp size={18} className="text-primary-500" /> Monthly Trends
                </h3>
                <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={monthlyData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6B7280', fontSize: 12 }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6B7280', fontSize: 12 }}
                                tickFormatter={(value) => `₹${value / 1000}k`}
                            />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                formatter={(value) => `₹${value.toLocaleString()}`}
                            />
                            <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} name="Income" barSize={20} />
                            <Bar dataKey="expense" fill="#EF4444" radius={[4, 4, 0, 0]} name="Expense" barSize={20} />
                            <Line type="monotone" dataKey="savings" stroke="#6366F1" strokeWidth={3} dot={{ r: 4, fill: '#6366F1' }} name="Savings" />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
