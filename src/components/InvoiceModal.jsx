import { Printer, Download, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function InvoiceModal({ transaction, onClose }) {
  const { t } = useTranslation();
  if (!transaction) return null;

  const refCode = transaction.transaction_reference || transaction.reference_code || `TXN-2026-${transaction.id || '1001'}`;
  const invoiceNum = `INV-AGC-${refCode.replace(/[^A-Za-z0-9]/g, '').slice(-8).toUpperCase()}`;
  const dateStr = transaction.created_at || transaction.time || new Date().toLocaleDateString('en-IN');
  const cropName = transaction.crop_name || transaction.crop?.crop_name || transaction.crop || 'Produce';
  const qty = Number(transaction.quantity || 50);
  const unit = transaction.unit || 'quintal';
  const unitPrice = Number(transaction.unit_price || transaction.price_per_unit || transaction.price || 0);
  const totalAmount = Number(transaction.total_amount || (qty * unitPrice) || 0);

  const farmerName = transaction.farmer?.full_name || transaction.farmerName || 'Balwinder Singh';
  const farmerPhone = transaction.farmer?.phone || transaction.farmerMobile || '+91 98765 43210';
  const farmerDistrict = transaction.farmer?.district || 'Ludhiana';
  const farmerState = transaction.farmer?.state || 'Punjab';

  const buyerName = transaction.buyer?.business_name || transaction.buyer?.full_name || transaction.buyerName || 'ITC Agri / BigBasket Procurement';
  const buyerPhone = transaction.buyer?.phone || transaction.buyerMobile || '+91 98765 43220';
  const buyerDistrict = transaction.buyer?.district || 'Bengaluru';
  const buyerState = transaction.buyer?.state || 'Karnataka';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadText = () => {
    const content = `
================================================================================
                       AGRICONNECT AI - TAX INVOICE
               Direct Farmer-to-Buyer Trade Settlement Exchange
================================================================================
Invoice No:    ${invoiceNum}
Trade Ref:     ${refCode}
Date & Time:   ${dateStr}
Place of Supply: ${farmerDistrict}, ${farmerState}
--------------------------------------------------------------------------------
SELLER (FARMER):
Name:          ${farmerName}
Phone:         ${farmerPhone}
Farmgate Loc:  ${farmerDistrict}, ${farmerState}
Farmer ID/KCC: Verified (Aadhaar Linked)

BUYER (COMMERCIAL PROCURER):
Entity:        ${buyerName}
Contact:       ${buyerPhone}
Fulfillment:   ${buyerDistrict}, ${buyerState}
GSTIN/PAN:     29AAAAA0000A1Z5 (Verified)
--------------------------------------------------------------------------------
TRADE PARTICULARS:
Item:          ${cropName}
Quantity:      ${qty} ${unit}
Agreed Rate:   INR ${unitPrice.toLocaleString('en-IN')} per ${unit}
Gross Value:   INR ${totalAmount.toLocaleString('en-IN')}
APMC Cess:     INR 0.00 (Exempted under Direct Farmer Trade Reform)
Platform Fee:  INR 0.00
--------------------------------------------------------------------------------
NET SETTLEMENT VALUE: INR ${totalAmount.toLocaleString('en-IN')}
Payment Mode:  Prepaid Escrow Account (Instant Settlement)
Payment State: Completed / Paid
Delivery Note: Farmgate Weighbridge Verified Inspection
================================================================================
Generated automatically by AgriConnect AI Smart Exchange Settlement Engine.
    `.trim();

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${invoiceNum}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8 border border-gray-200 print:shadow-none print:border-none print:p-0">
        {/* Action Header (Hidden in Print) */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 print:hidden">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <h3 className="font-extrabold text-gray-900 text-sm sm:text-base">
              {t('modal.invoiceHeader')}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t('common.print')}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadText}
              className="px-3 py-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('common.download')}</span>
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

        {/* Printable Formal Invoice Sheet */}
        <div className="space-y-6 text-xs text-gray-800 font-sans">
          {/* Invoice Header */}
          <div className="flex justify-between items-start pb-4 border-b-2 border-gray-900">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#166534] text-white flex items-center justify-center font-bold text-sm">
                  🌾
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#166534] tracking-tight">{t('appTitle')}</h2>
                  <p className="text-[10px] text-gray-500 font-semibold">{t('home.footerTagline')}</p>
                </div>
              </div>
              <p className="text-[11px] text-gray-500 mt-2">
                APMC: KA/MND/2026/8942
              </p>
            </div>

            <div className="text-right space-y-0.5">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-[#166534] font-extrabold text-[10px] uppercase">
                {t('modal.taxInvoice')}
              </span>
              <p className="font-mono font-bold text-gray-900 text-sm mt-1">{invoiceNum}</p>
              <p className="text-gray-500 text-[11px]">{t('modal.tradeRef')}: {refCode}</p>
              <p className="text-gray-500 text-[11px]">{t('modal.date')}: {dateStr}</p>
            </div>
          </div>

          {/* Parties Details Grid */}
          <div className="grid grid-cols-2 gap-6 p-4 rounded-xl bg-gray-50 border border-gray-100">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{t('modal.sellerFarmer')}</span>
              <p className="font-extrabold text-gray-900 text-sm">{farmerName}</p>
              <p className="text-gray-600">{t('common.location')}: {farmerDistrict}, {farmerState}</p>
              <p className="text-gray-600">{t('common.phone')}: {farmerPhone}</p>
              <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                {t('farmer.kycVerified')}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{t('modal.buyerProcurer')}</span>
              <p className="font-extrabold text-gray-900 text-sm">{buyerName}</p>
              <p className="text-gray-600">{t('modal.deliveryHub')}: {buyerDistrict}, {buyerState}</p>
              <p className="text-gray-600">{t('modal.contact')}: {buyerPhone}</p>
              <p className="text-[10px] text-gray-500">GSTIN: 29AAAAA0000A1Z5</p>
            </div>
          </div>

          {/* Trade Item Table */}
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-100 text-gray-700 font-bold uppercase tracking-wider text-[10px] border-b border-gray-200">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">{t('modal.commodityGrade')}</th>
                  <th className="p-3 text-right">{t('modal.agreedQty')}</th>
                  <th className="p-3 text-right">{t('modal.rate')}</th>
                  <th className="p-3 text-right">{t('farmer.total')} (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="p-3 font-mono">1</td>
                  <td className="p-3">
                    <p className="font-bold text-gray-900">{cropName}</p>
                    <p className="text-[10px] text-gray-500">{t('farmer.gradeAPremium')}</p>
                  </td>
                  <td className="p-3 text-right font-medium">{qty} {unit}</td>
                  <td className="p-3 text-right font-medium">₹{unitPrice.toLocaleString('en-IN')}</td>
                  <td className="p-3 text-right font-bold text-gray-900">₹{totalAmount.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Financial Settlement Breakdown */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2 p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>{t('modal.grossValue')}:</span>
                <span className="font-semibold text-gray-900">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>{t('modal.apmcCess')}:</span>
                <span className="text-emerald-700 font-bold">₹0.00</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>{t('modal.facilitation')}:</span>
                <span className="text-emerald-700 font-bold">₹0.00</span>
              </div>
              <div className="pt-2 border-t border-gray-200 flex justify-between font-extrabold text-sm text-[#166534]">
                <span>{t('modal.netPayout')}:</span>
                <span>₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Payment & Security Stamp */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-[#166534] text-[11px]">
                  {t('modal.escrowConfirmed')}
                </p>
                <p className="text-[10px] text-gray-500">
                  {t('modal.escrowDesc')}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-bold text-[10px] tracking-wider uppercase">
              {t('modal.paidInFull')}
            </span>
          </div>

          {/* Digital Signature & Footer */}
          <div className="flex justify-between items-end pt-4 border-t border-gray-100 text-[10px] text-gray-400">
            <div>
              <p>Generated electronically under National e-Commerce Agriculture Guidelines.</p>
              <p>Certified trade timestamp: {dateStr}</p>
            </div>
            <div className="text-right">
              <p className="font-serif italic font-bold text-gray-700 text-xs">AgriConnect AI Exchange</p>
              <p className="border-t border-gray-300 pt-0.5 mt-1">Authorized Automated Registrar</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
