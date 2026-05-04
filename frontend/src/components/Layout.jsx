import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from '../components/NotificationDropdown';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur-xl shadow-slate-950/20">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-400 to-violet-500 shadow-lg shadow-cyan-500/20 animate-float">
              <span className="text-2xl font-extrabold text-slate-950">U</span>
            </div>
            <div>
              <Link to="/" className="text-2xl font-black tracking-tight text-white hover:text-cyan-300 transition">
                Uphold
              </Link>
              <p className="mt-1 text-sm text-slate-400">Trading, markets and wallet management in one place.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <nav className="flex flex-wrap gap-2">
              <Link to="/" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-cyan-500 hover:text-slate-950">
                Dashboard
              </Link>
              <Link to="/trade" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-fuchsia-500 hover:text-slate-950">
                Trade
              </Link>
              <Link to="/deposit" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-emerald-500 hover:text-slate-950">
                Deposit
              </Link>
              <Link to="/withdraw" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-orange-500 hover:text-slate-950">
                Withdraw
              </Link>
              <Link to="/kyc" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-indigo-500 hover:text-slate-950">
                KYC
              </Link>
              <Link to="/chat" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-cyan-500 hover:text-slate-950">
                Customer Services
              </Link>
              {user?.role === 'admin' && (
                <>
                  <Link to="/admin" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-violet-500 hover:text-slate-950">
                    Admin
                  </Link>
                  <Link to="/admin/trades" className="rounded-2xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400">
                    Pending Trades
                  </Link>
                </>
              )}
            </nav>
            <div className="flex items-center gap-3">
              <NotificationDropdown />
              <button
                onClick={handleLogout}
                className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="w-full">
        {children}
      </main>

      <footer className="border-t border-slate-800 bg-slate-950/90 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">© 2026 Uphold. Built for modern crypto traders.</p>
          <div className="flex flex-wrap gap-3 text-sm text-slate-400">
            <a href="#" className="transition hover:text-white">Support</a>
            <a href="#" className="transition hover:text-white">Privacy</a>
            <a href="#" className="transition hover:text-white">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;