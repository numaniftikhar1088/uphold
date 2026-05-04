import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 bg-slate-950">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="w-full max-w-md space-y-6 rounded-3xl bg-slate-900/90 p-10 shadow-xl shadow-slate-950/20 mx-auto lg:mx-0">
          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-semibold">Create an Uphold account</h1>
            <p className="text-slate-400">Start building your crypto portfolio today.</p>
          </div>

          {error && <div className="rounded-xl bg-rose-500/10 px-4 py-3 text-rose-300">{error}</div>}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">Full name</span>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white shadow-inner outline-none focus:border-cyan-400"
                required
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">Email</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white shadow-inner outline-none focus:border-cyan-400"
                required
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">Password</span>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white shadow-inner outline-none focus:border-cyan-400"
                required
                minLength={6}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">Confirm password</span>
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white shadow-inner outline-none focus:border-cyan-400"
                required
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full rounded-2xl px-4 py-3 font-semibold text-slate-950 transition ${isSubmitting ? 'bg-slate-600 cursor-not-allowed' : 'bg-cyan-500 hover:bg-cyan-400'}`}
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-700 bg-slate-950/50 px-4 py-4 text-center">
            <p className="text-sm text-slate-400">Already have an account?</p>
            <Link
              to="/login"
              className="mt-2 block w-full rounded-xl border border-slate-600 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-cyan-500 hover:text-cyan-300"
            >
              Log in
            </Link>
          </div>
        </div>

        <div className="hidden lg:flex flex-col justify-center items-center space-y-6">
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400&h=300&fit=crop&crop=center"
              alt="Trading charts and market analysis"
              className="rounded-3xl shadow-2xl"
            />
            <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-sm rounded-2xl p-4 text-white">
              <p className="text-sm font-semibold">Real-time market insights</p>
              <p className="text-xs text-slate-300">Track crypto trends and make informed trades</p>
            </div>
          </div>
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=400&h=300&fit=crop&crop=center"
              alt="Cryptocurrency trading interface"
              className="rounded-3xl shadow-2xl"
            />
            <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-sm rounded-2xl p-4 text-white">
              <p className="text-sm font-semibold">Advanced trading tools</p>
              <p className="text-xs text-slate-300">Access professional-grade features</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
