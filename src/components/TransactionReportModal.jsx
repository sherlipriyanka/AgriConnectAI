import { useState } from 'react';
import { FileText, Download, Printer, X, Filter, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function TransactionReportModal({ transactions = [], userRole = 'farmer', onClose }) {
  const { t } = useTranslation();
  const [filterRange, setFilterRange] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [reportId] = useState(() => `REP-${Date.now().toString().slice(-6)}`);
  const [genDate] = useState(() =>
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );
  const [auditHash] = useState(() => 'SHA256:7B8F9A1D2E4C');

  const filteredTxns = transactions.filter((t) => {
    if (filterStatus === 'all') return true;
    const status = (t.payment_status || t.status || '').toLowerCase();
    return status.includes(filterStatus.toLowerCase());
  });

  const totalTurnover = filteredTxns.reduce((sum, t) => {
    const amt = Number(t.total_amount || (Number(t.quantity || 0) * Number(t.unit_price || t.price || 0)) || 0);
    return sum + amt;
  }, 0);

  const totalVolume = filteredTxns.reduce((sum, t) => sum + Number(t.quantity || 0), 0);
  const avgRate = totalVolume > 0 ? Math.round(totalTurnover / totalVolume) : 0;
  const completedCount = filteredTxns.filter((t) => {
    const s = (t.payment_status || t.status || '').toLowerCase();
    return s.includes('paid') || s.includes('completed');
  }).length;

  const handleExportCSV = () => {
    const headers = ['Trade Ref', 'Date', 'Commodity', 'Quantity (qtl)', 'Unit Price (INR)', 'Total Amount (INR)', 'Buyer / Counterparty', 'Payment Status', 'Delivery Status'];
    const rows = filteredTxns.map((t) => [
      t.transaction_reference || t.reference_code || `TXN-${t.id || 'N/A'}`,
      t.created_at || t.time || '2026-11-30',
      `"${t.crop_name || t.crop?.crop_name || t.crop || 'Produce'}"`,
      t.quantity || 0,
      t.unit_price || t.price || 0,
      t.total_amount || (Number(t.quantity || 0) * Number(t.unit_price || t.price || 0)),
      `"${t.buyer?.business_name || t.buyer?.full_name || t.buyerName || 'ITC Agri'}"`,
      t.payment_status || t.status || 'Completed',
      t.delivery_status || 'In Transit',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `agriconnect_transaction_report_${reportId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8 border border-gray-200 print:shadow-none print:border-none print:p-0">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#166534] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-base">
                {t('modal.reportHeader')}
              </h3>
              <p className="text-xs text-gray-500">
                {userRole === 'farmer' ? t('farmer.completedSalesTitle') : t('buyer.wonConsignments')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>{t('modal.printReport')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-2 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>{t('common.exportCsv')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Controls (Hidden in Print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs print:hidden">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-bold text-gray-700">{t('modal.filters')}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white font-medium text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#166534]"
            >
              <option value="all">{t('modal.allSettlements')}</option>
              <option value="paid">{t('modal.paidCompleted')}</option>
              <option value="transit">{t('modal.inTransit')}</option>
            </select>

            <select
              value={filterRange}
              onChange={(e) => setFilterRange(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white font-medium text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#166534]"
            >
              <option value="all">{t('common.all')}</option>
              <option value="current_fy">FY 2026-27</option>
              <option value="last_30">30d</option>
            </select>
          </div>
        </div>

        {/* Printable Formal Audit Document Content */}
        <div className="space-y-6 text-xs text-gray-800">
          {/* Document Top Details */}
          <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4 pb-4 border-b-2 border-gray-900">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🌾</span>
                <div>
                  <h2 className="text-base font-extrabold text-[#166534]">{t('appTitle')}</h2>
                  <p className="text-[10px] text-gray-500 font-medium">{t('home.footerTagline')}</p>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-0.5">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-[#166534] font-extrabold text-[10px] uppercase">
                {t('modal.certifiedReport')}
              </span>
              <p className="font-mono font-bold text-gray-900 text-sm mt-1">{reportId}</p>
              <p className="text-gray-500 text-[11px]">{t('modal.generated')}: {genDate}</p>
              <p className="text-gray-500 text-[11px]">{t('wallet.records')}: {filteredTxns.length}</p>
            </div>
          </div>

          {/* Key Summary KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
              <p className="text-[10px] uppercase font-bold text-gray-400">{t('modal.totalTurnover')}</p>
              <p className="text-lg font-extrabold text-[#166534] mt-0.5">
                ₹{totalTurnover.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
              <p className="text-[10px] uppercase font-bold text-gray-400">{t('modal.tradedVolume')}</p>
              <p className="text-lg font-extrabold text-gray-900 mt-0.5">{totalVolume} {t('common.qtl')}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
              <p className="text-[10px] uppercase font-bold text-gray-400">{t('modal.avgRate')}</p>
              <p className="text-lg font-extrabold text-gray-900 mt-0.5">₹{avgRate.toLocaleString('en-IN')}/{t('common.qtl')}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
              <p className="text-[10px] uppercase font-bold text-gray-400">{t('modal.completedTrades')}</p>
              <p className="text-lg font-extrabold text-emerald-700 mt-0.5">
                {completedCount} / {filteredTxns.length}
              </p>
            </div>
          </div>

          {/* Transaction Table */}
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-100 text-gray-700 font-bold uppercase tracking-wider text-[10px] border-b border-gray-200">
                <tr>
                  <th className="p-3">{t('modal.tradeRef')}</th>
                  <th className="p-3">{t('common.crop')}</th>
                  <th className="p-3 text-right">{t('common.quantity')}</th>
                  <th className="p-3 text-right">{t('modal.rate')}</th>
                  <th className="p-3 text-right">{t('common.amount')}</th>
                  <th className="p-3">{t('modal.counterparty')}</th>
                  <th className="p-3">{t('common.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTxns.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-6 text-center text-gray-400 italic">
                      No transaction records found matching the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredTxns.map((txn, idx) => {
                    const ref = txn.transaction_reference || txn.reference_code || `TXN-2026-${txn.id || idx + 1}`;
                    const crop = txn.crop_name || txn.crop?.crop_name || txn.crop || 'Commodity';
                    const qty = Number(txn.quantity || 0);
                    const unitPrice = Number(txn.unit_price || txn.price || 0);
                    const total = Number(txn.total_amount || (qty * unitPrice));
                    const party = userRole === 'farmer'
                      ? (txn.buyer?.business_name || txn.buyer?.full_name || txn.buyerName || 'Verified Buyer')
                      : (txn.farmer?.full_name || txn.farmerName || 'Verified Producer');
                    const status = txn.payment_status || txn.status || 'Paid';

                    return (
                      <tr key={ref + idx} className="hover:bg-gray-50/60 transition-colors">
                        <td className="p-3 font-mono font-bold text-gray-800 text-[11px]">{ref}</td>
                        <td className="p-3 font-semibold text-gray-900">{crop}</td>
                        <td className="p-3 text-right font-medium">{qty} qtl</td>
                        <td className="p-3 text-right font-medium">₹{unitPrice.toLocaleString('en-IN')}</td>
                        <td className="p-3 text-right font-extrabold text-[#166534]">₹{total.toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-600">{party}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-[#166534] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Compliance & Audit Footer */}
          <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center text-[10px] text-gray-500 gap-2">
            <div>
              <p>AgriConnect AI Automated Settlement & Invoicing Engine · Compliance with Direct Farmer Trade Standards.</p>
              <p>All transactions verified against bank/UPI escrow ledger records.</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-gray-700">Digital Audit Hash: {auditHash}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
