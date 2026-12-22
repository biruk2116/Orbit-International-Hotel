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
import PageHeader from '../../components/common/PageHeader';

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
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Folios & Receipts"
        title="Billing & Payments"
        actions={
          <div className="modern-tabs">
            <button
              onClick={() => { setTab('invoices'); setPage(1); }}
              className={tab === 'invoices' ? 'modern-tab-active' : 'modern-tab'}
            >
              Folios / Invoices
            </button>
            <button
              onClick={() => { setTab('payments'); setPage(1); }}
              className={tab === 'payments' ? 'modern-tab-active' : 'modern-tab'}
            >
              Payments
            </button>
          </div>
        }
      />

      {summary && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard title="Today" value={`$${summary.dailyRevenue.toLocaleString()}`} subtitle={`${summary.dailyTransactions} payments`} icon={DollarSign} accent="emerald" />
          <StatCard title="Month" value={`$${summary.monthlyRevenue.toLocaleString()}`} subtitle={`${summary.monthlyTransactions} payments`} icon={CreditCard} accent="navy" />
          <StatCard title="Outstanding" value={`$${summary.outstandingBalance.toLocaleString()}`} subtitle={`${summary.unpaidInvoiceCount} open`} icon={Receipt} accent="rose" />
          <StatCard
            title="Channels"
            value={summary.methodBreakdown?.length || 0}
            subtitle={summary.methodBreakdown?.map((m) => `${m._id}: $${m.total.toFixed(0)}`).join(' • ') || 'Card, Cash, Bank'}
            icon={CreditCard}
            accent="gold"
          />
        </div>
      )}

      {tab === 'invoices' && (
        <div className="luxury-card flex flex-wrap gap-2.5 p-3">
          <input
            type="text"
            placeholder="Search invoice # or guest..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="luxury-input h-8 max-w-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="luxury-input h-8 w-40"
          >
            <option value="">All Statuses</option>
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
            <table className="w-full text-left">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/70 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-2.5">Invoice</th>
                  <th className="px-4 py-2.5">Guest &amp; Room</th>
                  <th className="px-4 py-2.5">Total</th>
                  <th className="px-4 py-2.5">Paid</th>
                  <th className="px-4 py-2.5">Due</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-[var(--bg-secondary)]/50">
                    <td className="px-4 py-2.5 font-semibold text-[var(--accent-primary)]">{inv.invoiceNumber}</td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[var(--text-primary)]">{inv.guestId?.firstName} {inv.guestId?.lastName}</p>
                      <p className="text-[11.5px] text-[var(--text-secondary)]">
                        {inv.reservationId?.bookingRef} • Room {inv.reservationId?.roomId?.roomNumber || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums text-[var(--text-primary)]">${inv.totalAmount.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-emerald-600 tabular-nums dark:text-emerald-400">${inv.paidAmount.toFixed(2)}</td>
                    <td className="px-4 py-2.5 font-semibold text-rose-600 tabular-nums dark:text-rose-400">${inv.balanceDue.toFixed(2)}</td>
                    <td className="px-4 py-2.5"><Badge status={inv.status} /></td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button size="sm" variant="secondary" icon={FileDown} onClick={() => downloadBlob(`/billing/invoices/${inv._id}/pdf`, `${inv.invoiceNumber}.pdf`)}>
                          PDF
                        </Button>
                        {canManageBilling && (
                          <Button size="sm" variant="primary" onClick={() => openFolioModal(inv._id)}>
                            Folio
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3.5">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </div>
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/70 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-2.5">Receipt</th>
                  <th className="px-4 py-2.5">Invoice / Ref</th>
                  <th className="px-4 py-2.5">Guest</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-[var(--bg-secondary)]/50">
                    <td className="px-4 py-2.5 font-semibold text-[var(--accent-primary)]">{p.receiptNumber}</td>
                    <td className="px-4 py-2.5 text-[12px] text-[var(--text-secondary)]">{p.invoiceId?.invoiceNumber} • {p.reservationId?.bookingRef}</td>
                    <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">{p.guestId?.firstName} {p.guestId?.lastName}</td>
                    <td className="px-4 py-2.5 capitalize text-[var(--text-primary)]">{p.method.replace('_', ' ')}</td>
                    <td className="px-4 py-2.5 text-[11.5px] text-[var(--text-secondary)]">{new Date(p.paidAt).toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">+${p.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3.5">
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
          <div className="space-y-4">
            <div className="rounded-lg border border-[var(--border-color)] p-3.5">
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Itemized Charges</h4>
              <div className="space-y-1.5 text-[13px] text-[var(--text-primary)]">
                {selectedInvoice.lineItems.map((li, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{li.description}</span>
                    <span className="font-semibold tabular-nums">${li.amount.toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-[var(--border-color)] pt-2 text-[12px] text-[var(--text-secondary)]">
                  <span>Tax (12%)</span>
                  <span>${selectedInvoice.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Total / Paid / Due</span>
                  <span className="tabular-nums">
                    ${selectedInvoice.totalAmount.toFixed(2)} / ${selectedInvoice.paidAmount.toFixed(2)} /{' '}
                    <span className="text-rose-600 dark:text-rose-400">${selectedInvoice.balanceDue.toFixed(2)}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-3.5 md:grid-cols-2">
              <form onSubmit={handleAddCharge} className="space-y-2.5 rounded-lg border border-[var(--border-color)] p-3.5">
                <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Plus className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Add Charge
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

              <form onSubmit={handleRecordPayment} className="space-y-2.5 rounded-lg border border-[var(--border-color)] p-3.5">
                <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <CreditCard className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Record Payment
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
              <div className="text-[11.5px] text-[var(--text-secondary)]">
                <p className="mb-1 font-semibold uppercase text-[var(--text-primary)]">Recorded Payments</p>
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
