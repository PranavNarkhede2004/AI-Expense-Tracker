import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../services/api';
import { Wallet, ArrowRight } from 'lucide-react';

const Login = () => {
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await API.post('/auth/login', formData);
            localStorage.setItem('user', JSON.stringify(data));
            navigate('/');
            window.location.reload();
        } catch (error) {
            alert(error.response?.data?.message || 'Login Failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            {/* Left Side - Form */}
            <div className="w-full md:w-1/2 flex flex-col justify-center px-12 lg:px-24">
                <div className="mb-8">
                    <div className="flex items-center gap-2 text-primary-600 mb-4">
                        <Wallet className="w-8 h-8" />
                        <span className="text-2xl font-bold tracking-tight">ExpenseAI</span>
                    </div>
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">Welcome back</h1>
                    <p className="text-gray-500">Please enter your details to sign in.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <input type="email" name="email" onChange={handleChange} className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition" placeholder="you@example.com" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                        <input type="password" name="password" onChange={handleChange} className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition" placeholder="••••••••" required />
                    </div>

                    <button type="submit" disabled={loading} className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-lg transition-all shadow-lg shadow-primary-500/30 flex justify-center items-center gap-2">
                        {loading ? 'Signing in...' : 'Sign In'} <ArrowRight size={18} />
                    </button>
                </form>

                <p className="mt-8 text-center text-gray-500">
                    Don't have an account? <Link to="/register" className="text-primary-600 font-semibold hover:underline">Create account</Link>
                </p>
            </div>

            {/* Right Side - Image/Decoration */}
            <div className="hidden md:flex w-1/2 bg-gradient-to-br from-primary-600 to-secondary-600 relative overflow-hidden items-center justify-center">
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?q=80&w=2071&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
                <div className="relative z-10 text-white p-12 max-w-lg">
                    <h2 className="text-4xl font-bold mb-6 leading-tight">Master your finances with the power of AI.</h2>
                    <p className="text-lg text-primary-100">Track expenses, predict budgets, and get smart insights—all in one place.</p>
                </div>
                {/* Decorative circles */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary-500/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl"></div>
            </div>
        </div>
    );
};

export default Login;
