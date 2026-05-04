import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import coinService from '../services/coinService';
import tradeService from '../services/tradeService';
import TradingViewChart from '../components/TradingViewChart';

const TradePage = () => {
  const { user, updateUser, tradeUpdate } = useAuth();

  const [coins, setCoins]         = useState([]);
  const [symbol, setSymbol]       = useState('BTCUSDT');
  const [side, setSide]           = useState('buy');
  const [amount, setAmount]       = useState('');
  const [coinSearch, setCoinSearch] = useState('');
  const [interval, setInterval]   = useState('60');

  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');
  const [trades, setTrades]       = useState([]);
  const [activeTrade, setActiveTrade] = useState(null);
  const [elapsed, setElapsed]     = useState(0);

  // Load coins and user trades once
  useEffect(() => {
    const load = async () => {
      try {
        const [{ coins: coinList }, { trades: myTrades }] = await Promise.all([
          coinService.getAllCoins('', 200),
          tradeService.getMyTrades(),
        ]);
        setCoins(coinList);
        setTrades(myTrades);
        const pending = myTrades.find(
          (t) => t.status === 'pending' && t.amount > 0 && !(t.profit > 0) && !(t.loss > 0)
        );
        setActiveTrade(pending || null);
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, []);

  // Clear activeTrade in real-time when admin sets the result
  useEffect(() => {
    if (!tradeUpdate) return;
    // Merge the updated fields into the existing trade record
    setTrades((prev) => prev.map((t) =>
      t._id === tradeUpdate._id ? { ...t, ...tradeUpdate } : t
    ));
    if (activeTrade?._id === tradeUpdate._id) {
      setActiveTrade(null);
      setElapsed(0);
      const msg = tradeUpdate.profit > 0
        ? `Trade closed — Profit: +$${Number(tradeUpdate.profit).toFixed(2)}`
        : `Trade closed — Loss: -$${Number(tradeUpdate.loss).toFixed(2)}`;
      setSuccess(msg);
    }
  }, [tradeUpdate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live count-up timer while trade is pending
  useEffect(() => {
    if (!activeTrade) { setElapsed(0); return; }
    const start = new Date(activeTrade.openedAt || activeTrade.createdAt).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeTrade]);

  const filteredCoins = useMemo(() => {
    if (!coinSearch.trim()) return coins;
    const q = coinSearch.toUpperCase();
    return coins.filter((c) => c.symbol.includes(q) || c.name.toUpperCase().includes(q));
  }, [coins, coinSearch]);

  const selectedCoin = useMemo(
    () => coins.find((c) => c.symbol === symbol) || null,
    [coins, symbol]
  );

  const estimatedTotal = useMemo(() => {
    const a = parseFloat(amount);
    return a > 0 ? a : 0;
  }, [amount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const a = parseFloat(amount);
    if (!a || a <= 0) { setError('Enter a valid amount.'); return; }

    setLoading(true);
    try {
      const { trade, balance } = await tradeService.executeTrade({
        symbol,
        side,
        amount: a,
        entryPrice: selectedCoin?.price || null,
      });
      setTrades((prev) => [trade, ...prev]);
      setActiveTrade(trade);
      setSuccess(`${side.toUpperCase()} trade opened for $${a.toFixed(2)} of ${symbol}.`);
      setAmount('');
      updateUser({ ...user, balance });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to open trade. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const INTERVALS = [
    { label: '1m', value: '1' },
    { label: '5m', value: '5' },
    { label: '15m', value: '15' },
    { label: '1h', value: '60' },
    { label: '4h', value: '240' },
    { label: '1D', value: 'D' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-3xl bg-slate-900/80 px-8 py-6 shadow-xl shadow-slate-950/30">
          <div>
            <p className="text-xs uppercase tracking-widest text-cyan-300/70">Trading terminal</p>
            <h1 className="mt-1 text-3xl font-bold text-white">Live trading</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-slate-800 px-5 py-3 text-center">
              <p className="text-xs text-slate-400">Balance</p>
              <p className="text-xl font-bold text-white">${user?.balance?.toFixed(2)}</p>
            </div>
            <Link to="/deposit" className="rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400">
              Add funds
            </Link>
          </div>
        </header>

        <div className="grid gap-6 xl:grid-cols-[1fr_340px] items-start">

          {/* Chart */}
          <div className="rounded-3xl bg-slate-900/80 p-4 shadow-2xl ring-1 ring-white/5">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span className="text-base font-semibold text-white">{symbol}</span>
              {selectedCoin && (
                <span className={`text-sm font-semibold ${selectedCoin.priceChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ${selectedCoin.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
                  {' '}({selectedCoin.priceChangePercent?.toFixed(2)}%)
                </span>
              )}
              <div className="ml-auto flex gap-1">
                {INTERVALS.map((iv) => (
                  <button
                    key={iv.value}
                    onClick={() => setInterval(iv.value)}
                    className={`rounded-xl px-3 py-1 text-xs font-semibold transition ${interval === iv.value ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    {iv.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ height: '520px', width: '100%' }}>
              <TradingViewChart symbol={symbol} interval={interval} height={520} />
            </div>
          </div>

          {/* Order form + coin picker */}
          <div className="flex flex-col gap-4">

            {/* Coin search & picker */}
            <div className="rounded-3xl bg-slate-900/80 p-4 shadow-lg ring-1 ring-white/5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-400">Select coin</h2>
              <input
                type="search"
                placeholder="Search coins..."
                value={coinSearch}
                onChange={(e) => setCoinSearch(e.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400"
              />
              <div className="mt-3 max-h-48 overflow-y-auto space-y-1">
                {filteredCoins.slice(0, 60).map((coin) => (
                  <button
                    key={coin.symbol}
                    onClick={() => { setSymbol(coin.symbol); setCoinSearch(''); }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition ${symbol === coin.symbol ? 'bg-cyan-500/20 text-cyan-300' : 'hover:bg-slate-800 text-slate-300'}`}
                  >
                    <span className="font-medium">{coin.symbol}</span>
                    <span className="text-slate-400">${coin.price?.toLocaleString(undefined, { maximumFractionDigits: 6 })}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Trade form */}
            <div className="rounded-3xl bg-slate-900/85 p-5 shadow-lg ring-1 ring-white/5">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-slate-400">Open trade</h2>

              {activeTrade && (
                <div className="mb-4 rounded-2xl bg-amber-500/10 px-4 py-3 ring-1 ring-amber-500/20">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase text-amber-400">Active trade</p>
                    <span className="font-mono text-sm font-bold text-amber-300">
                      {String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-200">
                    {activeTrade.side?.toUpperCase()} {activeTrade.symbol} — ${activeTrade.amount?.toFixed(2)}
                  </p>
                  <div className="mt-2 h-1 w-full rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-1 rounded-full bg-amber-400 transition-all duration-1000"
                      style={{ width: `${Math.min((elapsed / 60) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-xs text-slate-400">Waiting for result...</p>
                    <button
                      onClick={async () => {
                        try {
                          const { balance } = await tradeService.cancelTrade(activeTrade._id);
                          setActiveTrade(null);
                          setElapsed(0);
                          setTrades((prev) => prev.map((t) =>
                            t._id === activeTrade._id ? { ...t, status: 'closed', closedAt: new Date() } : t
                          ));
                          updateUser({ ...user, balance });
                          setSuccess('Trade cancelled. Your amount has been returned.');
                        } catch {
                          setError('Failed to cancel trade.');
                        }
                      }}
                      className="rounded-lg bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/40 transition"
                    >
                      Cancel trade
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {error   && <div className="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</div>}
                {success && <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{success}</div>}

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSide('buy')}
                    className={`rounded-2xl py-3 text-sm font-bold transition ${side === 'buy' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    onClick={() => setSide('sell')}
                    className={`rounded-2xl py-3 text-sm font-bold transition ${side === 'sell' ? 'bg-rose-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    Sell
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-400">Amount (USD)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="rounded-2xl bg-slate-950/80 px-4 py-3 text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>You invest</span>
                    <span className="text-white font-semibold">${estimatedTotal.toFixed(2)}</span>
                  </div>
                  {selectedCoin && (
                    <div className="mt-1 flex justify-between text-slate-400">
                      <span>Entry price</span>
                      <span>${selectedCoin.price?.toLocaleString(undefined, { maximumFractionDigits: 8 })}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || !!activeTrade}
                  className={`w-full rounded-2xl py-3 text-sm font-bold transition ${side === 'buy' ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-rose-500 hover:bg-rose-400'} text-slate-950 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400`}
                >
                  {loading ? 'Opening...' : activeTrade ? 'Trade in progress' : `${side === 'buy' ? 'Buy' : 'Sell'} ${symbol}`}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Trade history */}
        <section className="rounded-3xl bg-slate-900/80 p-6 shadow-lg">
          <h2 className="mb-4 text-lg font-semibold text-white">Trade history</h2>
          {trades.length === 0 ? (
            <p className="text-slate-400">No trades yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-slate-300">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-6">Symbol</th>
                    <th className="pb-3 pr-6">Side</th>
                    <th className="pb-3 pr-6">Amount</th>
                    <th className="pb-3 pr-6">Result</th>
                    <th className="pb-3 pr-6">Status</th>
                    <th className="pb-3">Opened</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {trades.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-800/40">
                      <td className="py-3 pr-6 font-medium text-white">{t.symbol}</td>
                      <td className={`py-3 pr-6 font-semibold ${t.side === 'buy' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {t.side?.toUpperCase()}
                      </td>
                      <td className="py-3 pr-6">${(t.amount ?? t.total)?.toFixed(2)}</td>
                      <td className="py-3 pr-6">
                        {t.profit > 0 && <span className="text-emerald-400">+${t.profit.toFixed(2)}</span>}
                        {t.loss   > 0 && <span className="text-rose-400">-${t.loss.toFixed(2)}</span>}
                        {!(t.profit > 0) && !(t.loss > 0) && <span className="text-slate-500">—</span>}
                      </td>
                      <td className="py-3 pr-6">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.status === 'pending' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-700 text-slate-300'}`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500 text-xs">
                        {new Date(t.openedAt || t.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default TradePage;
