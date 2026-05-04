import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import requestService from '../services/requestService';
import { Link } from 'react-router-dom';

const WithdrawPage = () => {
  const { user, token } = useAuth();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchRequests = async () => {
      if (!token) return;
      setLoading(true);
      try {
        const { withdraws } = await requestService.getMyWithdraws();
        setRequests(withdraws);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const value = Number(amount);
    if (!value || value <= 0) {
      setError('Enter a valid amount');
      return;
    }

    try {
      const { withdraw } = await requestService.createWithdraw(value);
      setSuccess('Withdraw request submitted successfully');
      setRequests((prev) => [withdraw, ...prev]);
      setAmount('');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to submit withdraw request');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-col gap-4 rounded-3xl bg-slate-900/80 p-8 shadow-xl shadow-slate-950/30 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300/80">Withdraws</p>
            <h1 className="mt-2 text-4xl font-semibold">Request a withdrawal</h1>
            <p className="mt-2 text-slate-400">Submit a withdrawal request and track its approval status.</p>
          </div>
          <Link to="/" className="rounded-2xl bg-slate-800 px-5 py-3 text-slate-200 transition hover:bg-slate-700">
            Back to dashboard
          </Link>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <div className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
            <h2 className="text-xl font-semibold text-white">New withdrawal request</h2>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && <div className="rounded-2xl bg-rose-500/10 px-4 py-3 text-rose-300">{error}</div>}
              {success && <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-emerald-300">{success}</div>}

              <label className="block text-sm text-slate-300">
                Amount (USD)
                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
                  placeholder="50.00"
                />
              </label>

              <button className="w-full rounded-2xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400">
                Submit withdraw request
              </button>
            </form>
          </div>

          <div className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
            <h2 className="text-xl font-semibold text-white">Your balance</h2>
            <p className="mt-4 text-slate-300">Current account balance: <span className="font-semibold text-white">${user?.balance?.toFixed(2)}</span></p>
            <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/80 p-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Request info</p>
              <p className="mt-4 text-slate-400">Withdraw requests are reviewed by an admin and balance is updated on approval.</p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-white">Withdrawal history</h2>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{requests.length} requests</span>
          </div>

          <div className="mt-6 space-y-3">
            {loading ? (
              <p className="text-slate-400">Loading requests...</p>
            ) : requests.length === 0 ? (
              <p className="text-slate-400">No withdraw requests yet.</p>
            ) : (
              requests.map((request) => (
                <div key={request._id} className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
                  <div className="flex items-center justify-between gap-4 text-slate-300">
                    <div>
                      <div className="font-semibold text-white">${request.amount.toFixed(2)}</div>
                      <div className="text-sm text-slate-500">{new Date(request.createdAt).toLocaleString()}</div>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-sm ${
                      request.status === 'approved'
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : request.status === 'rejected'
                        ? 'bg-rose-500/10 text-rose-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {request.status}
                    </span>
                  </div>
                  {request.note && <p className="mt-3 text-slate-400">Note: {request.note}</p>}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default WithdrawPage;
