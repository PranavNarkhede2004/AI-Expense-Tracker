import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, PieChart, PlusCircle, LayoutDashboard, BrainCircuit, Wallet } from 'lucide-react';

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const user = JSON.parse(localStorage.getItem('user'));

    const onLogout = () => {
        localStorage.removeItem('user');
        navigate('/login');
    };

    if (!user) return null;

    const isActive = (path) => location.pathname === path ? 'text-primary-600 bg-primary-50' : 'text-gray-500 hover:text-primary-600 hover:bg-gray-50';

    return (
        <nav className="glass sticky top-0 z-50 mb-8 border-b border-gray-100">
            <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                <Link to="/" className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-secondary-500 bg-clip-text text-transparent flex items-center gap-2">
                    <Wallet className="text-primary-600" /> ExpenseAI
                </Link>

                <div className="flex items-center gap-2 bg-white/50 p-1.5 rounded-full border border-gray-100 shadow-sm hidden md:flex">
                    <Link to="/" className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${isActive('/')}`}>
                        <LayoutDashboard size={18} /> Dashboard
                    </Link>
                    <Link to="/analytics" className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${isActive('/analytics')}`}>
                        <PieChart size={18} /> Analytics
                    </Link>
                    <Link to="/ai-insights" className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${isActive('/ai-insights')}`}>
                        <BrainCircuit size={18} /> AI Insights
                    </Link>
                </div>

                <div className="flex items-center gap-4">
                    <Link to="/add-transaction" className="bg-primary-600 text-white px-5 py-2.5 rounded-full hover:bg-primary-700 transition shadow-lg shadow-primary-500/30 flex items-center gap-2 font-medium">
                        <PlusCircle size={18} /> <span className="hidden sm:inline">Add New</span>
                    </Link>
                    <button onClick={onLogout} className="text-gray-400 hover:text-red-500 p-2 rounded-full hover:bg-red-50 transition">
                        <LogOut size={20} />
                    </button>
                    <Link to="/profile" className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold shadow-md hover:scale-105 transition">
                        {user.name.charAt(0).toUpperCase()}
                    </Link>
                </div>
            </div>

            {/* Mobile Menu Placeholder - can be expanded */}
            <div className="md:hidden flex justify-around py-3 border-t border-gray-100 bg-white">
                <Link to="/" className={`p-2 rounded-lg ${isActive('/')}`}><LayoutDashboard /></Link>
                <Link to="/analytics" className={`p-2 rounded-lg ${isActive('/analytics')}`}><PieChart /></Link>
                <Link to="/ai-insights" className={`p-2 rounded-lg ${isActive('/ai-insights')}`}><BrainCircuit /></Link>
            </div>
        </nav>
    );
};

export default Navbar;
