import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import requestService from '../services/requestService';
import kycService from '../services/kycService';
import tradeService from '../services/tradeService';

const AdminDashboardPage = () => {
  const { user } = useAuth();
  const [depositRequests, setDepositRequests] = useState([]);
  const [withdrawRequests, setWithdrawRequests] = useState([]);
  const [kycUsers, setKycUsers] = useState([]);
  const [adminTrades, setAdminTrades] = useState([]);
  const [tradeResults, setTradeResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [{ deposits }, { withdraws }, { users }, { trades }] = await Promise.all([
        requestService.getAllDeposits(),
        requestService.getAllWithdraws(),
        kycService.getPendingKyc(),
        tradeService.getAdminTrades(),
      ]);
      setDepositRequests(deposits);
      setWithdrawRequests(withdraws);
      setKycUsers(users);
      setAdminTrades(trades);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleNoteChange = (id, value) => {
    setNotes((prev) => ({ ...prev, [id]: value }));
  };

  const handleRequestAction = async (type, id, action) => {
    setError('');
    try {
      const note = notes[id];
      if (type === 'deposit') {
        if (action === 'approve') {
          await requestService.approveDeposit(id, note);
        } else {
          await requestService.rejectDeposit(id, note);
        }
      } else {
        if (action === 'approve') {
          await requestService.approveWithdraw(id, note);
        } else {
          await requestService.rejectWithdraw(id, note);
        }
      }
      await loadAdminData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to update request');
    }
  };

  const handleKycAction = async (userId, action) => {
    setError('');
    try {
      if (action === 'verify') {
        await kycService.verifyKyc(userId, notes[userId]);
      } else {
        await kycService.rejectKyc(userId, notes[userId]);
      }
      await loadAdminData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to update KYC status');
    }
  };

  const handleTradeResultChange = (tradeId, field, value) => {
    setTradeResults((prev) => ({
      ...prev,
      [tradeId]: {
        ...prev[tradeId],
        [field]: value,
      },
    }));
  };

  const handleTradeResultSubmit = async (tradeId) => {
    setError('');
    try {
      const result = tradeResults[tradeId] || {};
      const profit = parseFloat(result.profit);
      if (Number.isNaN(profit)) {
        setError('Please enter a valid profit/loss value');
        return;
      }
      const payload = { profit };
      if (result.endPrice) {
        const endPrice = parseFloat(result.endPrice);
        if (!Number.isNaN(endPrice)) {
          payload.endPrice = endPrice;
        }
      }
      await tradeService.setTradeResult(tradeId, payload);
      await loadAdminData();
      setTradeResults((prev) => ({ ...prev, [tradeId]: {} }));
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to assign trade result');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-col gap-4 rounded-3xl bg-slate-900/80 p-8 shadow-xl shadow-slate-950/30 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300/80">Admin panel</p>
            <h1 className="mt-2 text-4xl font-semibold">Manage users and requests</h1>
            <p className="mt-2 text-slate-400">Approve deposits, withdrawals, and KYC submissions from one dashboard.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/admin/trades"
              className="rounded-2xl bg-amber-500 px-5 py-3 text-center font-bold text-slate-950 transition hover:bg-amber-400"
            >
              ⚡ Pending Trades
            </Link>
            <Link
              to="/admin/chat"
              className="rounded-2xl bg-cyan-500 px-5 py-3 text-center font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              Open admin chat
            </Link>
            <Link
              to="/"
              className="rounded-2xl bg-slate-800 px-5 py-3 text-center font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Back to dashboard
            </Link>
          </div>
        </header>

        {error && <div className="rounded-3xl bg-rose-500/10 p-5 text-rose-200">{error}</div>}

        <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <div className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">Deposit requests</h2>
                <p className="mt-1 text-slate-400">Review incoming deposit requests and approve funds instantly.</p>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{depositRequests.length} pending</span>
            </div>
            <div className="space-y-4">
              {loading ? (
                <p className="text-slate-400">Loading requests...</p>
              ) : depositRequests.length === 0 ? (
                <p className="text-slate-400">No deposit requests available.</p>
              ) : (
                depositRequests.map((request) => (
                  <div key={request._id} className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="font-semibold text-white">${request.amount.toFixed(2)}</div>
                        <div className="mt-1 text-sm text-slate-500">{request.userId?.name} • {request.userId?.email}</div>
                        <div className="mt-2 text-sm text-slate-400">{new Date(request.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="flex flex-col gap-3 sm:items-end">
                        <textarea
                          value={notes[request._id] || ''}
                          onChange={(e) => handleNoteChange(request._id, e.target.value)}
                          placeholder="Optional note"
                          className="min-h-[88px] w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none sm:w-72"
                        />
                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() => handleRequestAction('deposit', request._id, 'approve')}
                            className="rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleRequestAction('deposit', request._id, 'reject')}
                            className="rounded-2xl bg-rose-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-rose-400"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">Withdrawal requests</h2>
                <p className="mt-1 text-slate-400">Check account balance and approve or reject withdrawal requests.</p>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{withdrawRequests.length} pending</span>
            </div>
            <div className="space-y-4">
              {loading ? (
                <p className="text-slate-400">Loading requests...</p>
              ) : withdrawRequests.length === 0 ? (
                <p className="text-slate-400">No withdrawal requests available.</p>
              ) : (
                withdrawRequests.map((request) => (
                  <div key={request._id} className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="font-semibold text-white">${request.amount.toFixed(2)}</div>
                        <div className="mt-1 text-sm text-slate-500">{request.userId?.name} • {request.userId?.email}</div>
                        <div className="mt-2 text-sm text-slate-400">{new Date(request.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="flex flex-col gap-3 sm:items-end">
                        <textarea
                          value={notes[request._id] || ''}
                          onChange={(e) => handleNoteChange(request._id, e.target.value)}
                          placeholder="Optional note"
                          className="min-h-[88px] w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none sm:w-72"
                        />
                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() => handleRequestAction('withdraw', request._id, 'approve')}
                            className="rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleRequestAction('withdraw', request._id, 'reject')}
                            className="rounded-2xl bg-rose-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-rose-400"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">Manage trade results</h2>
              <p className="mt-1 text-slate-400">Assign profit or loss to pending trades for specific users.</p>
            </div>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{adminTrades.filter((trade) => trade.status === 'pending').length} pending</span>
          </div>

          <div className="space-y-4">
            {loading ? (
              <p className="text-slate-400">Loading trade data...</p>
            ) : adminTrades.filter((trade) => trade.status === 'pending').length === 0 ? (
              <p className="text-slate-400">No pending trades available for manual result assignment.</p>
            ) : (
              adminTrades
                .filter((trade) => trade.status === 'pending')
                .map((trade) => (
                  <div key={trade._id} className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
                    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                      <div>
                        <div className="font-semibold text-white">{trade.symbol} • {trade.side.toUpperCase()}</div>
                        <div className="mt-1 text-sm text-slate-500">User: {trade.userId?.name || 'Unknown'} • {trade.userId?.email || ''}</div>
                        <div className="mt-2 text-sm text-slate-400">Started: {trade.startTime ? new Date(trade.startTime).toLocaleString() : 'N/A'}</div>
                        <div className="mt-1 text-sm text-slate-400">Initial price: ${trade.startPrice?.toFixed(2) || '0.00'}</div>
                      </div>
                      <div className="space-y-3">
                        <input
                          type="number"
                          step="any"
                          value={tradeResults[trade._id]?.profit || ''}
                          onChange={(e) => handleTradeResultChange(trade._id, 'profit', e.target.value)}
                          placeholder="Profit / Loss"
                          className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
                        />
                        <input
                          type="number"
                          step="any"
                          value={tradeResults[trade._id]?.endPrice || ''}
                          onChange={(e) => handleTradeResultChange(trade._id, 'endPrice', e.target.value)}
                          placeholder="Optional end price"
                          className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
                        />
                        <button
                          onClick={() => handleTradeResultSubmit(trade._id)}
                          className="w-full rounded-2xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                        >
                          Apply profit/loss
                        </button>
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>
        </section>

        <section className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">Pending KYC verifications</h2>
              <p className="mt-1 text-slate-400">Review uploaded documents and verify user identities.</p>
            </div>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{kycUsers.length} pending</span>
          </div>

          <div className="space-y-4">
            {loading ? (
              <p className="text-slate-400">Loading KYC submissions...</p>
            ) : kycUsers.length === 0 ? (
              <p className="text-slate-400">No pending KYC verifications at the moment.</p>
            ) : (
              kycUsers.map((pending) => (
                <div key={pending._id} className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
                  <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                    <div>
                      <div className="font-semibold text-white">{pending.name}</div>
                      <div className="mt-1 text-sm text-slate-500">{pending.email}</div>
                      <div className="mt-4 text-slate-400">Uploaded documents are available for review.</div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-3 text-sm text-slate-300">
                          <div className="font-semibold text-slate-100">ID front</div>
                          <div className="mt-2 text-slate-500 break-words">{pending.kycData?.idFront ? 'Uploaded' : 'Missing'}</div>
                        </div>
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-3 text-sm text-slate-300">
                          <div className="font-semibold text-slate-100">ID back</div>
                          <div className="mt-2 text-slate-500 break-words">{pending.kycData?.idBack ? 'Uploaded' : 'Missing'}</div>
                        </div>
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-3 text-sm text-slate-300">
                          <div className="font-semibold text-slate-100">Selfie</div>
                          <div className="mt-2 text-slate-500 break-words">{pending.kycData?.selfie ? 'Uploaded' : 'Missing'}</div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-3">
                      <textarea
                        value={notes[pending._id] || ''}
                        onChange={(e) => handleNoteChange(pending._id, e.target.value)}
                        placeholder="Optional note for user"
                        className="min-h-[88px] w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
                      />
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => handleKycAction(pending._id, 'verify')}
                          className="rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                        >
                          Verify
                        </button>
                        <button
                          onClick={() => handleKycAction(pending._id, 'reject')}
                          className="rounded-2xl bg-rose-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-rose-400"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
