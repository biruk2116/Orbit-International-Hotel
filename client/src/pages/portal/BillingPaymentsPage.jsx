import { useCallback, useEffect, useState } from 'react';
import { CreditCard, FileDown, Plus, DollarSign, Receipt } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLES } from '../../config/roles';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function BillingPaymentsPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const canManageBilling = [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST].includes(user?.role);

  const [tab, setTab] = useState('invoices'); // 'invoices' | 'payments'
  const [summary, setSummary] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoicePayments, setInvoicePayments] = useState([]);
  const [payForm, setPayForm] = useState({ amount: '', method: 'card', referenceCode: '' });
  const [chargeForm, setChargeForm] = useState({ type: 'service', description: '', quantity: 1, unitPrice: 25 });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, invRes, payRes] = await Promise.all([
        api.get('/billing/summary'),
        api.get(`/billing/invoices?page=${page}&limit=12${statusFilter ? `&status=${statusFilter}` : ''}${search ? `&search=${encodeURIComponent(search)}` : ''}`),
        api.get(`/billing/payments?page=${page}&limit=15`),
      ]);
      setSummary(sumRes.data?.data || null);
      setInvoices(invRes.data?.data || []);
      setPagination(tab === 'invoices' ? invRes.data?.pagination : payRes.data?.pagination);
      setPayments(payRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search, tab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openFolioModal = async (invId) => {
    const res = await api.get(`/billing/invoices/${invId}`);
    const inv = res.data?.data?.invoice;
    setSelectedInvoice(inv);
    setInvoicePayments(res.data?.data?.payments || []);
    setPayForm({ amount: inv?.balanceDue || '', method: 'card', referenceCode: '' });
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setSubmitting(true);
    try {
      await api.post('/billing/payments', {
        invoiceId: selectedInvoice._id,
        amount: Number(payForm.amount),
        method: payForm.method,
        referenceCode: payForm.referenceCode,
      });
      addToast({ title: 'Payment Recorded', message: 'Receipt generated & balance updated.', type: 'success' });
      await openFolioModal(selectedInvoice._id);
      loadData();
    } catch (err) {
      addToast({ title: 'Payment Error', message: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCharge = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setSubmitting(true);
    try {
      await api.post(`/billing/invoices/${selectedInvoice._id}/charges`, {
        ...chargeForm,
        quantity: Number(chargeForm.quantity),
        unitPrice: Number(chargeForm.unitPrice),
      });
      addToast({ title: 'Charge Posted', message: 'Folio recalculated automatically.', type: 'success' });
      setChargeForm({ type: 'service', description: '', quantity: 1, unitPrice: 25 });
      await openFolioModal(selectedInvoice._id);
      loadData();
    } catch (err) {
      addToast({ title: 'Charge Error', message: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400">
            Folios, Receipts & Collections
          </p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900 dark:text-ivory-100">Billing & Payments</h2>
        </div>

        <div className="inline-flex rounded-lg border border-ivory-300 bg-white p-1 dark:border-navy-700 dark:bg-navy-900">
          <button
            onClick={() => { setTab('invoices'); setPage(1); }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              tab === 'invoices' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Guest Folios / Invoices
          </button>
          <button
            onClick={() => { setTab('payments'); setPage(1); }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              tab === 'payments' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Payment History
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Today's Collections" value={`$${summary.dailyRevenue.toLocaleString()}`} subtitle={`${summary.dailyTransactions} payments today`} icon={DollarSign} accent="emerald" />
          <StatCard title="Monthly Collections" value={`$${summary.monthlyRevenue.toLocaleString()}`} subtitle={`${summary.monthlyTransactions} payments MTD`} icon={CreditCard} accent="navy" />
          <StatCard title="Outstanding Balance" value={`$${summary.outstandingBalance.toLocaleString()}`} subtitle={`${summary.unpaidInvoiceCount} open invoices`} icon={Receipt} accent="rose" />
          <StatCard
            title="Payment Channels"
            value={summary.methodBreakdown?.length || 0}
            subtitle={summary.methodBreakdown?.map((m) => `${m._id}: $${m.total.toFixed(0)}`).join(' • ') || 'Cash, Card, Bank, Mobile'}
            icon={CreditCard}
            accent="gold"
          />
        </div>
      )}

      {tab === 'invoices' && (
        <div className="luxury-card flex flex-wrap gap-3 p-4">
          <input
            type="text"
            placeholder="Search invoice # or guest name..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="luxury-input max-w-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="luxury-input w-44"
          >
            <option value="">All Billing Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading financial records..." />
      ) : tab === 'invoices' ? (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase text-slate-500 dark:border-navy-800 dark:bg-navy-800/60">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Guest & Room</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Balance Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200 dark:divide-navy-800">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-ivory-50/70 dark:hover:bg-navy-800/40">
                    <td className="px-4 py-3 font-bold text-gold-600 dark:text-gold-400">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{inv.guestId?.firstName} {inv.guestId?.lastName}</p>
                      <p className="text-xs text-slate-500">
                        {inv.reservationId?.bookingRef} • Room {inv.reservationId?.roomId?.roomNumber || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">${inv.totalAmount.toFixed(2)}</td>
                    <td className="px-4 py-3 text-emerald-600 tabular-nums">${inv.paidAmount.toFixed(2)}</td>
                    <td className="px-4 py-3 font-bold text-rose-600 tabular-nums">${inv.balanceDue.toFixed(2)}</td>
                    <td className="px-4 py-3"><Badge status={inv.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Button size="sm" variant="secondary" icon={FileDown} onClick={() => downloadBlob(`/billing/invoices/${inv._id}/pdf`, `${inv.invoiceNumber}.pdf`)}>
                          PDF
                        </Button>
                        {canManageBilling && (
                          <Button size="sm" variant="primary" onClick={() => openFolioModal(inv._id)}>
                            Manage Folio
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </div>
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase text-slate-500 dark:border-navy-800 dark:bg-navy-800/60">
                <tr>
                  <th className="px-4 py-3">Receipt #</th>
                  <th className="px-4 py-3">Invoice / Booking</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200 dark:divide-navy-800">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-bold text-gold-600">{p.receiptNumber}</td>
                    <td className="px-4 py-3 text-xs">{p.invoiceId?.invoiceNumber} • {p.reservationId?.bookingRef}</td>
                    <td className="px-4 py-3">{p.guestId?.firstName} {p.guestId?.lastName}</td>
                    <td className="px-4 py-3 capitalize">{p.method.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{new Date(p.paidAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-600 tabular-nums">+${p.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* Folio Management Modal */}
      <Modal
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={`Folio ${selectedInvoice?.invoiceNumber || ''}`}
        subtitle={`${selectedInvoice?.guestId?.firstName} ${selectedInvoice?.guestId?.lastName}`}
        maxWidth="max-w-3xl"
      >
        {selectedInvoice && (
          <div className="space-y-5">
            <div className="rounded-xl border border-ivory-200 p-4 dark:border-navy-800">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Itemized Charges</h4>
              <div className="space-y-1.5 text-sm">
                {selectedInvoice.lineItems.map((li, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{li.description}</span>
                    <span className="font-semibold tabular-nums">${li.amount.toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-ivory-200 pt-2 text-xs text-slate-500 dark:border-navy-800">
                  <span>Tax (12%)</span>
                  <span>${selectedInvoice.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Total / Paid / Balance Due</span>
                  <span className="tabular-nums">
                    ${selectedInvoice.totalAmount.toFixed(2)} / ${selectedInvoice.paidAmount.toFixed(2)} /{' '}
                    <span className="text-rose-600">${selectedInvoice.balanceDue.toFixed(2)}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <form onSubmit={handleAddCharge} className="space-y-3 rounded-xl border border-ivory-200 p-4 dark:border-navy-800">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                  <Plus className="h-3.5 w-3.5 text-gold-500" /> Post Additional Charge
                </h4>
                <select value={chargeForm.type} onChange={(e) => setChargeForm((c) => ({ ...c, type: e.target.value }))} className="luxury-input">
                  <option value="service">Concierge / Spa / Laundry</option>
                  <option value="restaurant">Restaurant / Minibar</option>
                  <option value="other">Other Charge</option>
                </select>
                <input required placeholder="Description" value={chargeForm.description} onChange={(e) => setChargeForm((c) => ({ ...c, description: e.target.value }))} className="luxury-input" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min="1" value={chargeForm.quantity} onChange={(e) => setChargeForm((c) => ({ ...c, quantity: e.target.value }))} placeholder="Qty" className="luxury-input" />
                  <input type="number" step="0.01" min="0" value={chargeForm.unitPrice} onChange={(e) => setChargeForm((c) => ({ ...c, unitPrice: e.target.value }))} placeholder="Price" className="luxury-input" />
                </div>
                <Button type="submit" size="sm" variant="secondary" loading={submitting}>Add Charge</Button>
              </form>

              <form onSubmit={handleRecordPayment} className="space-y-3 rounded-xl border border-ivory-200 p-4 dark:border-navy-800">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                  <CreditCard className="h-3.5 w-3.5 text-gold-500" /> Record Payment
                </h4>
                <input
                  type="number"
                  step="0.01"
                  required
                  disabled={selectedInvoice.balanceDue <= 0}
                  value={payForm.amount}
                  onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="Amount"
                  className="luxury-input"
                />
                <select value={payForm.method} onChange={(e) => setPayForm((p) => ({ ...p, method: e.target.value }))} className="luxury-input">
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="mobile">Mobile Payment</option>
                </select>
                <input placeholder="Transaction Ref #" value={payForm.referenceCode} onChange={(e) => setPayForm((p) => ({ ...p, referenceCode: e.target.value }))} className="luxury-input" />
                <Button type="submit" size="sm" variant="gold" loading={submitting} disabled={selectedInvoice.balanceDue <= 0}>
                  {selectedInvoice.balanceDue <= 0 ? 'Fully Paid' : 'Record Payment'}
                </Button>
              </form>
            </div>

            {invoicePayments.length > 0 && (
              <div className="text-xs text-slate-500">
                <p className="mb-1 font-bold uppercase">Recorded Payments:</p>
                {invoicePayments.map((p) => (
                  <p key={p._id}>{p.receiptNumber} • {p.method.toUpperCase()} • ${p.amount.toFixed(2)} • {new Date(p.paidAt).toLocaleString()}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
