import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import coinService from '../services/coinService';
import TradingViewChart from '../components/TradingViewChart';

const DashboardPage = () => {
  const { user } = useAuth();
  const [coins, setCoins]         = useState([]);
  const [search, setSearch]       = useState('');
  const [coinLoading, setCoinLoading] = useState(false);
  const [chartSymbol, setChartSymbol] = useState('BTCUSDT');
  const [chartInterval, setChartInterval] = useState('60');

  const INTERVALS = [
    { label: '1m', value: '1' },
    { label: '5m', value: '5' },
    { label: '15m', value: '15' },
    { label: '1h', value: '60' },
    { label: '4h', value: '240' },
    { label: '1D', value: 'D' },
  ];

  useEffect(() => {
    const fetchCoins = async () => {
      setCoinLoading(true);
      try {
        const { coins: coinData } = await coinService.getAllCoins('', 100);
        setCoins(coinData);
      } catch (error) {
        console.error(error);
      } finally {
        setCoinLoading(false);
      }
    };
    fetchCoins();
  }, []);

  const filteredCoins = useMemo(() => {
    if (!search.trim()) return coins;
    const q = search.toUpperCase();
    return coins.filter((c) => c.symbol.includes(q) || c.name.toUpperCase().includes(q));
  }, [coins, search]);

  const btc = coins.find((c) => c.symbol === 'BTCUSDT');
  const chartCoin = coins.find((c) => c.symbol === chartSymbol);

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-[1400px] space-y-6">

        {/* Hero */}
        <header className="overflow-hidden rounded-3xl bg-slate-900/80 px-8 py-7 shadow-xl shadow-slate-950/30 backdrop-blur-xl">
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-center">
            <div className="space-y-4">
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-300/80">Uphold</p>
              <h1 className="text-4xl font-extrabold tracking-tight text-white">
                Modern crypto insights + instant trade access
              </h1>
              <p className="max-w-xl text-base text-slate-400">
                Monitor live markets, manage your wallet, and jump into orders from the same unified dashboard.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/trade" className="rounded-2xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">
                  Open Trading Terminal
                </Link>
                <Link to="/market" className="rounded-2xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white">
                  View All Markets
                </Link>
                <Link to="/deposit" className="rounded-2xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white">
                  Deposit Funds
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-slate-950/90 via-slate-900 to-cyan-950/80 p-5 shadow-2xl shadow-cyan-500/10 ring-1 ring-white/10">
              <div className="mb-4 flex items-center justify-between text-slate-300">
                <span className="text-xs uppercase tracking-[0.25em]">Quick trade</span>
                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-widest text-slate-300">Live</span>
              </div>
              <div className="space-y-3">
                <div className="rounded-2xl bg-slate-900/80 p-4 ring-1 ring-white/5">
                  <p className="text-xs text-slate-400">Top pair</p>
                  <p className="mt-1 text-2xl font-bold text-white">BTC/USDT</p>
                  {btc && (
                    <p className={`mt-0.5 text-sm font-semibold ${btc.priceChangePercent >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      ${btc.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      {' '}({btc.priceChangePercent >= 0 ? '+' : ''}{btc.priceChangePercent?.toFixed(2)}%)
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-slate-900/80 p-4 ring-1 ring-white/5">
                  <p className="text-xs text-slate-400">Available balance</p>
                  <p className="mt-1 text-2xl font-bold text-white">${user?.balance?.toFixed(2)}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link to="/trade" className="rounded-2xl bg-cyan-500 py-2.5 text-center text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">Buy BTC</Link>
                  <Link to="/trade" className="rounded-2xl bg-rose-500 py-2.5 text-center text-sm font-semibold text-slate-950 transition hover:bg-rose-400">Sell BTC</Link>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Profile | Market | Chart — 3 columns at xl */}
        <section className="grid gap-6 xl:grid-cols-[300px_280px_1fr]">

          {/* Account overview */}
          <div className="rounded-3xl bg-slate-900/80 p-6 shadow-lg shadow-slate-950/20">
            <h2 className="text-base font-semibold text-white">Account overview</h2>
            <div className="mt-4 space-y-3 text-slate-300">
              <div className="rounded-2xl bg-slate-950/80 p-4 ring-1 ring-white/5">
                <p className="text-xs text-slate-400">Name</p>
                <p className="mt-1 font-semibold text-white truncate">{user?.name}</p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 p-4 ring-1 ring-white/5">
                <p className="text-xs text-slate-400">Email</p>
                <p className="mt-1 font-semibold text-white truncate">{user?.email}</p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 p-4 ring-1 ring-white/5">
                <p className="text-xs text-slate-400">Balance</p>
                <p className="mt-1 text-xl font-bold text-white">${user?.balance?.toFixed(2)}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-950/80 p-4 ring-1 ring-white/5">
                  <p className="text-xs text-slate-400">Role</p>
                  <p className="mt-1 text-sm font-semibold text-white">{user?.role}</p>
                </div>
                <div className="rounded-2xl bg-slate-950/80 p-4 ring-1 ring-white/5">
                  <p className="text-xs text-slate-400">KYC</p>
                  <p className="mt-1 text-sm font-semibold text-white">{user?.kycStatus}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Market watch */}
          <div className="rounded-3xl bg-slate-900/80 p-5 shadow-lg shadow-slate-950/20 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-white">Market watch</h2>
              <Link to="/market" className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition">
                View all →
              </Link>
            </div>
            <input
              type="search"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400 mb-3"
            />
            <div className="flex-1 overflow-y-auto max-h-[480px] rounded-2xl border border-slate-800 bg-slate-950/80">
              <table className="min-w-full divide-y divide-slate-800 text-left text-sm text-slate-300">
                <thead className="sticky top-0 bg-slate-900 text-slate-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2">Coin</th>
                    <th className="px-3 py-2">Price</th>
                    <th className="px-3 py-2">24h</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {coinLoading ? (
                    <tr><td colSpan="3" className="px-3 py-6 text-center text-slate-400">Loading...</td></tr>
                  ) : filteredCoins.slice(0, 30).map((coin) => (
                    <tr
                      key={coin.symbol}
                      onClick={() => setChartSymbol(coin.symbol)}
                      className={`cursor-pointer transition ${chartSymbol === coin.symbol ? 'bg-cyan-500/10' : 'hover:bg-slate-800/60'}`}
                    >
                      <td className="px-3 py-2">
                        <div className={`text-xs font-semibold ${chartSymbol === coin.symbol ? 'text-cyan-300' : 'text-slate-100'}`}>{coin.symbol}</div>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-200">
                        ${coin.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                      </td>
                      <td className={`px-3 py-2 text-xs font-semibold ${coin.priceChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {coin.priceChangePercent >= 0 ? '+' : ''}{coin.priceChangePercent?.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live chart */}
          <div className="rounded-3xl bg-slate-900/80 p-5 shadow-lg ring-1 ring-white/5 flex flex-col">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold text-white">{chartSymbol}</span>
              {chartCoin && (
                <span className={`text-sm font-semibold ${chartCoin.priceChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ${chartCoin.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
                  {' '}({chartCoin.priceChangePercent >= 0 ? '+' : ''}{chartCoin.priceChangePercent?.toFixed(2)}%)
                </span>
              )}
              <div className="ml-auto flex gap-1">
                {INTERVALS.map((iv) => (
                  <button
                    key={iv.value}
                    onClick={() => setChartInterval(iv.value)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${chartInterval === iv.value ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    {iv.label}
                  </button>
                ))}
              </div>
              <Link to="/trade" className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition">
                Trade this
              </Link>
            </div>
            <div className="flex-1">
              <TradingViewChart symbol={chartSymbol} interval={chartInterval} height={460} />
            </div>
          </div>
        </section>

        {/* Feature cards */}
        <section className="grid gap-6 md:grid-cols-3">
          <div className="relative overflow-hidden rounded-3xl bg-slate-900/80 p-6 shadow-lg">
            <img src="https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400&h=300&fit=crop&crop=center" alt="Analytics" className="w-full h-40 object-cover rounded-2xl" />
            <div className="mt-4">
              <h3 className="text-base font-semibold text-white">Advanced Analytics</h3>
              <p className="text-sm text-slate-400">Deep market insights and trend analysis</p>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-slate-900/80 p-6 shadow-lg">
            <img src="https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=400&h=300&fit=crop&crop=center" alt="Trading" className="w-full h-40 object-cover rounded-2xl" />
            <div className="mt-4">
              <h3 className="text-base font-semibold text-white">Smart Trading</h3>
              <p className="text-sm text-slate-400">Instant buy/sell with live TradingView charts</p>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-slate-900/80 p-6 shadow-lg">
            <img src="https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=400&h=300&fit=crop&crop=center" alt="Portfolio" className="w-full h-40 object-cover rounded-2xl" />
            <div className="mt-4">
              <h3 className="text-base font-semibold text-white">Portfolio Insights</h3>
              <p className="text-sm text-slate-400">Comprehensive trade history and balance tracking</p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default DashboardPage;
