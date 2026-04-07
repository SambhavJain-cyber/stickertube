import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Wallet as WalletIcon, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  History, 
  RefreshCcw, 
  Loader2, 
  TrendingUp, 
  CreditCard,
  ChevronRight
} from 'lucide-react';
import api from '../services/api';

const Wallet = () => {
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchWallet = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);
      
      const [walletRes, transRes] = await Promise.all([
        api.get('/monetisation/wallet'),
        api.get('/monetisation/transactions')
      ]);
      setWallet(walletRes.data);
      setTransactions(transRes.data || []);
    } catch (error) {
      console.error('Failed to load wallet data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchWallet();
    }
  }, [user]);

  const handlePayout = async () => {
    if (!wallet?.balance_paise || wallet.balance_paise < 50000) {
      alert('Minimum payout is ₹500 (50,000 paise).');
      return;
    }
    try {
      await api.post('/monetisation/payout', { amount_paise: wallet.balance_paise });
      alert('Payout requested successfully! 🚀');
      fetchWallet();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to request payout.');
    }
  };

  if (!user) {
    return (
      <div className="flex h-[80vh] items-center justify-center text-gray-400 p-8 text-center">
        Please login to view your earnings wallet.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  // Convert paise to Rupees
  const balance = (wallet?.balance_paise || 0) / 100;
  const totalEarned = (wallet?.total_earned_paise || 0) / 100;
  const totalPaid = (wallet?.total_paid_paise || 0) / 100;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-lg shadow-purple-500/20">
            <WalletIcon className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Earnings Wallet</h1>
            <p className="text-sm text-gray-500">Manage your creator revenue</p>
          </div>
        </div>
        <button 
          onClick={() => fetchWallet(true)} 
          className="flex items-center gap-2 px-4 py-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] rounded-xl text-gray-300 font-medium transition-all text-sm active:scale-95"
        >
          <RefreshCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Syncing...' : 'Sync Wallet'}
        </button>
      </div>

      {/* Balance Card - Glassmorphic Branded */}
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-[32px] p-8 mb-8 text-white relative overflow-hidden shadow-2xl shadow-purple-500/30 group">
        {/* Animated background accent */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white opacity-[0.03] rounded-full -mr-40 -mt-40 transition-transform duration-700 group-hover:scale-110"></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-pink-500/10 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-2">
            <p className="text-white/70 font-semibold tracking-wider text-xs uppercase">Available to Withdraw</p>
            <CreditCard className="w-5 h-5 text-white/30" />
          </div>
          <h2 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 drop-shadow-sm">
            <span className="text-3xl font-bold opacity-80 mr-1">₹</span>
            {balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </h2>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-6 border-t border-white/10">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-xs text-white/50 mb-1">Lifetime Earned</p>
                <p className="text-lg font-bold flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-green-300" />
                  ₹{totalEarned.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="w-px h-8 bg-white/10" />
              <div>
                <p className="text-xs text-white/50 mb-1">Total Withdrawn</p>
                <p className="text-lg font-bold flex items-center gap-1.5 opacity-80">
                  <ArrowDownCircle className="w-4 h-4 text-red-300" />
                  ₹{totalPaid.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
            
            <button
              onClick={handlePayout}
              disabled={balance < 500}
              className="bg-white text-indigo-700 px-8 py-3.5 rounded-2xl font-bold hover:bg-gray-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-xl shadow-black/10 flex items-center justify-center gap-2 group/btn"
            >
              Withdraw Funds
              <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* Transactions Section */}
      <div className="bg-card border border-border rounded-[32px] p-8 shadow-sm">
        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
          <History className="text-gray-500 w-5 h-5" /> 
          Transaction History
        </h3>
        
        {transactions.length === 0 ? (
          <div className="text-center py-16 bg-white/[0.02] rounded-3xl border border-dashed border-white/[0.08]">
            <div className="w-12 h-12 bg-white/[0.04] rounded-full flex items-center justify-center mx-auto mb-4">
              <RefreshCcw className="text-gray-600 w-6 h-6" />
            </div>
            <p className="text-gray-400 font-medium">No transactions yet.</p>
            <p className="text-xs text-gray-600 mt-1 max-w-[240px] mx-auto">Upload more stickers and GIFs to start earning revenue from downloads and shares!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {transactions.map((tx) => (
              <div key={tx.transaction_id || tx.id} className="flex items-center justify-between p-5 bg-white/[0.02] border border-white/[0.05] rounded-3xl hover:bg-white/[0.04] transition-all group">
                <div className="flex items-center gap-5">
                  <div className={`p-3 flex-shrink-0 rounded-2xl ${
                    tx.type === 'earning' 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {tx.type === 'earning' ? <ArrowUpCircle className="w-5 h-5" /> : <ArrowDownCircle className="w-5 h-5" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-white mb-0.5">{tx.description || (tx.type === 'earning' ? 'Revenue Earned' : 'Withdrawal')}</h4>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>{new Date(tx.created_at || tx.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span>•</span>
                      <span className="uppercase tracking-widest bg-white/[0.05] px-1.5 py-0.5 rounded text-[10px] font-bold">
                        {tx.status || 'Completed'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className={`font-black text-lg ${tx.type === 'earning' ? 'text-green-400' : 'text-red-400'}`}>
                  {tx.type === 'earning' ? '+' : '-'} ₹{((tx.amount_paise || tx.amount || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <p className="text-center text-xs text-gray-600 mt-8 leading-relaxed max-w-lg mx-auto">
        Earnings are processed daily. Withdrawals to UPI or Bank accounts are typically completed within 2-4 business days. Minimum withdrawal: ₹500.
      </p>
    </div>
  );
};

export default Wallet;
