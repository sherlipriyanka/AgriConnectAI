import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet as WalletIcon,
  PlusCircle,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  History,
  CheckCircle2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { walletApi, getStoredUser } from '../api/client';

export default function Wallet() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = getStoredUser();

  const [wallet, setWallet] = useState({ balance: 350000, currency: 'INR', verification_status: 'verified' });
  const [transactions, setTransactions] = useState([]);
  const [, setLoading] = useState(false);

  // Deposit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [amount, setAmount] = useState('25000');
  const [method, setMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const loadWallet = async () => {
    setLoading(true);
    try {
      const [wRes, txRes] = await Promise.allSettled([
        walletApi.get(),
        walletApi.getTransactions(),
      ]);

      if (wRes.status === 'fulfilled' && wRes.value) {
        setWallet(wRes.value);
      }
      if (txRes.status === 'fulfilled') {
        const txs = Array.isArray(txRes.value) ? txRes.value : txRes.value?.transactions || [];
        setTransactions(txs);
      }
    } catch {
      // Default fallback sample ledger
      setTransactions([
        {
          id: 'tx-1',
          transaction_type: 'credit',
          amount: 250000,
          description: 'Initial advance procurement escrow deposit via UPI',
          created_at: '29/11/2026, 11:00 AM',
          balance_after: 250000,
        },
        {
          id: 'tx-2',
          transaction_type: 'credit',
          amount: 100000,
          description: 'Top-up for Ludhiana Basmati Consignment',
          created_at: '30/11/2026, 02:30 PM',
          balance_after: 350000,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadWallet();
  }, []);

  const handleDeposit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      await walletApi.deposit(amount, method);
      setMessage(`✅ Successfully added ₹${Number(amount).toLocaleString('en-IN')} to your procurement wallet.`);
      setModalOpen(false);
      loadWallet();
    } catch (err) {
      setMessage(`❌ ${err.message || 'Deposit simulation failed'}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <WalletIcon className="w-7 h-7 text-[#166534]" />
            {t('wallet.title')}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {t('wallet.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all hover:scale-103"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t('buyer.addSandboxFunds')}</span>
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#166534] flex items-center justify-between">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
      )}

      {/* Main Balance Card */}
      <div className="bg-gradient-to-br from-[#14532d] via-[#166534] to-[#15803d] rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                {t('wallet.availableBalance')}
              </span>
              <p className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-1">
                ₹{(wallet.balance || 350000).toLocaleString('en-IN')}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold backdrop-blur-md flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
              {t('wallet.escrowGuaranteed')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/15 text-xs">
            <div>
              <span className="text-emerald-200 text-[11px]">{t('wallet.accountHolder')}</span>
              <p className="font-bold text-white mt-0.5">{user?.business_name || user?.full_name || 'Commercial Procurement'}</p>
            </div>
            <div>
              <span className="text-emerald-200 text-[11px]">{t('wallet.accountType')}</span>
              <p className="font-bold text-white mt-0.5 capitalize">{user?.role || t('common.buyer')}</p>
            </div>
            <div>
              <span className="text-emerald-200 text-[11px]">{t('wallet.kycStatus')}</span>
              <p className="font-bold text-[#86efac] mt-0.5 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t('common.verified')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Escrow Information Notice */}
      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-[#166534]">{t('wallet.noticeTitle')}</span>
          <p className="text-emerald-800 text-[11px] mt-0.5">
            {t('wallet.noticeDesc')}
          </p>
        </div>
      </div>

      {/* Transaction Statement Table */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <h3 className="font-extrabold text-base text-gray-900 flex items-center gap-2">
            <History className="w-5 h-5 text-[#166534]" />
            {t('wallet.ledgerTitle')}
          </h3>
          <span className="text-xs text-gray-400">{transactions.length} {t('wallet.records')}</span>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-8 text-xs text-gray-400">
            {t('wallet.noTxns')}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {transactions.map((tx) => {
              const isCredit = tx.transaction_type === 'credit' || tx.type === 'credit';
              const amt = tx.amount || 0;

              return (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit ? 'bg-green-100 text-[#166534]' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{tx.description || tx.note || 'Procurement Transaction'}</p>
                      <p className="text-[11px] text-gray-400">{tx.created_at || tx.time || 'Today'}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className={`font-extrabold text-sm ${isCredit ? 'text-[#166534]' : 'text-red-600'}`}>
                      {isCredit ? '+' : '-'}₹{Number(amt).toLocaleString('en-IN')}
                    </p>
                    {tx.balance_after !== undefined && (
                      <p className="text-[10px] text-gray-400 font-mono">
                        Bal: ₹{Number(tx.balance_after).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Funds Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{t('buyer.addSandboxFunds')}</h3>
                <p className="text-xs text-gray-500">{t('buyer.instantTopUp')}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">{t('buyer.presetAmounts')}</label>
                <div className="grid grid-cols-2 gap-2">
                  {[25000, 50000, 100000, 250000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        amount === String(preset)
                          ? 'bg-[#166534] text-white border-[#166534]'
                          : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      +₹{preset.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('buyer.customAmount')}</label>
                <input
                  type="number"
                  min="1000"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('buyer.simulatedMethod')}</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
                >
                  <option value="UPI">UPI</option>
                  <option value="NetBanking">NetBanking</option>
                  <option value="Card">Debit Card</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold shadow transition-all disabled:opacity-60"
                >
                  {submitting ? t('buyer.simulating') : `${t('wallet.depositBtn')} ₹${Number(amount).toLocaleString('en-IN')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
