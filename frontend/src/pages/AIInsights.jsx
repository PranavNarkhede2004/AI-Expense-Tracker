import { useState, useEffect } from 'react';
import API from '../services/api';
import { Sparkles, TrendingUp, AlertTriangle, Lightbulb, RefreshCw, Target, BookOpen, CheckCircle } from 'lucide-react';

const AIInsights = () => {
    const [prediction, setPrediction] = useState(null);
    const [insights, setInsights] = useState(null); // Changed to object for structured data
    const [loading, setLoading] = useState(false);

    const getPrediction = async () => {
        setLoading(true);
        try {
            const expensesRes = await API.get('/expense/all');
            const transactions = expensesRes.data;

            // 1. Filter only expenses
            const expenses = transactions.filter(t => t.type === 'expense');

            // 2. Group by Month (for regression) AND Category (for tips)
            const monthlyData = {};
            const categoryData = {};

            expenses.forEach(t => {
                // Monthly
                const date = new Date(t.date);
                const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                if (!monthlyData[monthKey]) monthlyData[monthKey] = 0;
                monthlyData[monthKey] += t.amount;

                // Category
                if (!categoryData[t.category]) categoryData[t.category] = 0;
                categoryData[t.category] += t.amount;
            });

            // 3. Sort by date (oldest to newest) to create a time series
            const sortedMonths = Object.keys(monthlyData).sort();
            const monthlyTotals = sortedMonths.map(month => monthlyData[month]);

            if (monthlyTotals.length < 2) {
                setPrediction(0); // Not enough data
                return;
            }

            const { data } = await API.post('/ai/predict', {
                expenses: monthlyTotals,
                category_expenses: categoryData
            });

            setPrediction(data.predicted_budget);
            setInsights(data); // Store full response
        } catch (error) {
            console.error("Error fetching prediction", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="animate-fade-in-up max-w-6xl mx-auto pb-20">
            <div className="mb-10 text-center">
                <div className="inline-flex items-center justify-center p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg mb-4">
                    <Sparkles className="text-white w-8 h-8" />
                </div>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">AI Financial Assistant</h1>
                <p className="text-lg text-gray-500">Advanced analytics and personalized advice.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* 1. Budget Prediction Card (Left Column) */}
                <div className="lg:col-span-1 space-y-8">
                    <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 relative group">
                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary-500 to-purple-600"></div>
                        <div className="p-8">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-3 bg-indigo-50 text-primary-600 rounded-xl">
                                    <TrendingUp size={24} />
                                </div>
                                <h3 className="text-xl font-bold text-gray-800">Budget Forecast</h3>
                            </div>

                            <div className="bg-gray-50 rounded-2xl p-6 text-center mb-6 border border-gray-100">
                                {prediction !== null ? (
                                    <div className="animate-fade-in">
                                        <p className="text-sm text-gray-500 mb-1 font-medium uppercase tracking-wide">Next Month</p>
                                        <span className="text-4xl font-extrabold text-gray-900 tracking-tight">₹{Math.round(prediction).toLocaleString()}</span>
                                    </div>
                                ) : (
                                    <div className="py-2 text-gray-400">
                                        <p>Ready to analyze</p>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={getPrediction}
                                disabled={loading}
                                className="w-full bg-primary-600 hover:bg-primary-700 text-white py-4 rounded-xl font-bold shadow-lg shadow-primary-500/30 transition-all active:scale-[0.98] flex justify-center items-center gap-2 group-hover:shadow-primary-500/40"
                            >
                                {loading ? (
                                    <><RefreshCw className="animate-spin" size={20} /> Analyzing...</>
                                ) : (
                                    <><Sparkles size={20} /> Generate Insights</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* 2. Structured Insights (Right Column - 2 wide) */}
                <div className="lg:col-span-2">
                    {insights ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">

                            {/* Problems */}
                            <div className="bg-white p-6 rounded-3xl shadow-sm border border-red-100">
                                <div className="flex items-center gap-3 mb-4 text-red-600">
                                    <AlertTriangle size={24} />
                                    <h3 className="font-bold text-lg">Spending Alerts</h3>
                                </div>
                                <ul className="space-y-3">
                                    {insights.problems && insights.problems.length > 0 ? (
                                        insights.problems.map((prob, idx) => (
                                            <li key={idx} className="flex gap-2 text-gray-700 text-sm">
                                                <span className="text-red-500">•</span> {prob}
                                            </li>
                                        ))
                                    ) : (
                                        <p className="text-gray-500 italic">No critical issues found.</p>
                                    )}
                                </ul>
                            </div>

                            {/* Tips */}
                            <div className="bg-white p-6 rounded-3xl shadow-sm border border-blue-100">
                                <div className="flex items-center gap-3 mb-4 text-blue-600">
                                    <Lightbulb size={24} />
                                    <h3 className="font-bold text-lg">Smart Tips</h3>
                                </div>
                                <ul className="space-y-3">
                                    {insights.tips && insights.tips.length > 0 ? (
                                        insights.tips.map((tip, idx) => (
                                            <li key={idx} className="flex gap-2 text-gray-700 text-sm">
                                                <span className="text-blue-500">•</span> {tip}
                                            </li>
                                        ))
                                    ) : (
                                        <p className="text-gray-500 italic">No tips available.</p>
                                    )}
                                </ul>
                            </div>

                            {/* Savings */}
                            <div className="bg-white p-6 rounded-3xl shadow-sm border border-green-100">
                                <div className="flex items-center gap-3 mb-4 text-green-600">
                                    <Target size={24} />
                                    <h3 className="font-bold text-lg">Savings Goal</h3>
                                </div>
                                <p className="text-gray-700 font-medium">{insights.savings}</p>
                            </div>

                            {/* Budget Recommendation */}
                            <div className="bg-white p-6 rounded-3xl shadow-sm border border-indigo-100">
                                <div className="flex items-center gap-3 mb-4 text-indigo-600">
                                    <BookOpen size={24} />
                                    <h3 className="font-bold text-lg">Budget Plan</h3>
                                </div>
                                <p className="text-gray-700 font-medium">{insights.budgetAdvice}</p>
                            </div>

                        </div>
                    ) : (
                        <div className="h-full bg-gray-50 rounded-3xl border border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 p-10 min-h-[300px]">
                            <Sparkles className="w-16 h-16 mb-4 opacity-20" />
                            <p className="text-lg font-medium">Click "Generate Insights" to analyze your finances.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AIInsights;
