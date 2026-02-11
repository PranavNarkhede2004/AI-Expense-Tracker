import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Save, X } from 'lucide-react';

const AddTransaction = () => {
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        category: 'Food',
        type: 'expense',
        date: new Date().toISOString().split('T')[0]
    });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await API.post('/expense/add', formData);
            navigate('/');
        } catch (error) {
            alert('Failed to add transaction');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">Add New Transaction</h1>
                    <button onClick={() => navigate('/')} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                        <input type="text" name="description" value={formData.description} onChange={handleChange} className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition" placeholder="e.g., Groceries, Salary, Rent" required />
                    </div>

                    {/* Amount & Date */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Amount (₹)</label>
                            <div className="relative">
                                <span className="absolute left-4 top-3.5 text-gray-400 font-bold">₹</span>
                                <input type="number" name="amount" value={formData.amount} onChange={handleChange} className="w-full pl-8 pr-4 py-3 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition" placeholder="0.00" required />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                            <input type="date" name="date" value={formData.date} onChange={handleChange} className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition" required />
                        </div>
                    </div>

                    {/* Type Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Transaction Type</label>
                        <div className="flex gap-4">
                            <label className={`flex-1 cursor-pointer py-3 px-4 rounded-lg border text-center font-medium transition ${formData.type === 'expense' ? 'bg-red-50 border-red-200 text-red-600 ring-2 ring-red-100' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                                <input type="radio" name="type" value="expense" checked={formData.type === 'expense'} onChange={handleChange} className="hidden" />
                                Expense
                            </label>
                            <label className={`flex-1 cursor-pointer py-3 px-4 rounded-lg border text-center font-medium transition ${formData.type === 'income' ? 'bg-green-50 border-green-200 text-green-600 ring-2 ring-green-100' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                                <input type="radio" name="type" value="income" checked={formData.type === 'income'} onChange={handleChange} className="hidden" />
                                Income
                            </label>
                        </div>
                    </div>

                    {/* Category */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                        <select name="category" value={formData.category} onChange={handleChange} className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition bg-white">
                            <option value="Food">🍔 Food & Dining</option>
                            <option value="Shopping">🛍️ Shopping</option>
                            <option value="Transport">🚕 Transport</option>
                            <option value="Utilities">💡 Utilities</option>
                            <option value="Entertainment">🎬 Entertainment</option>
                            <option value="Health">⚕️ Health</option>
                            <option value="Salary">💰 Salary</option>
                            <option value="Freelance">💻 Freelance</option>
                            <option value="Other">🔌 Other</option>
                        </select>
                    </div>

                    <div className="pt-4">
                        <button type="submit" disabled={loading} className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-primary-500/30 flex justify-center items-center gap-2">
                            {loading ? 'Saving...' : 'Save Transaction'} <Save size={20} />
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddTransaction;
