import { useCallback, useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

export default function GuestsDirectoryPage() {
  const [guests, setGuests] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  const loadGuests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/guests?page=${page}&limit=15${search ? `&search=${encodeURIComponent(search)}` : ''}`);
      setGuests(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadGuests();
  }, [loadGuests]);

  const openDetail = async (id) => {
    const res = await api.get(`/guests/${id}`);
    setDetail(res.data?.data || null);
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Guest Profiles & Loyalty"
        title="Guests Directory"
        actions={
          <div className="relative w-60 sm:w-72">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <input
              type="text"
              placeholder="Search name, email, phone..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="luxury-input h-8 pl-8.5"
            />
          </div>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading guest profiles..." />
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/70 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-2.5">Guest</th>
                  <th className="px-4 py-2.5">Contact</th>
                  <th className="px-4 py-2.5">ID / Origin</th>
                  <th className="px-4 py-2.5">Tier</th>
                  <th className="px-4 py-2.5">Stays</th>
                  <th className="px-4 py-2.5 text-right">History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {guests.map((g) => (
                  <tr key={g._id} className="hover:bg-[var(--bg-secondary)]/50">
                    <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">{g.firstName} {g.lastName}</td>
                    <td className="px-4 py-2.5 text-[12px]">
                      <p className="text-[var(--text-primary)]">{g.email}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{g.phone}</p>
                    </td>
                    <td className="px-4 py-2.5 text-[12px] text-[var(--text-secondary)]">{g.nationality} • {g.idNumber || 'No ID'}</td>
                    <td className="px-4 py-2.5"><Badge variant="gold">{g.vipStatus}</Badge></td>
                    <td className="px-4 py-2.5 text-[12px] tabular-nums text-[var(--text-primary)]">{g.totalStays} • ${g.totalSpent?.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => openDetail(g._id)} className="text-[12px] font-semibold text-[var(--accent-primary)] hover:underline">
                        View
                      </button>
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
      )}

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.guest.firstName} ${detail.guest.lastName}` : ''}
        subtitle={detail?.guest.email}
      >
        {detail && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 p-3 text-[12px] text-[var(--text-primary)]">
              <p><strong>Phone:</strong> {detail.guest.phone}</p>
              <p><strong>VIP Tier:</strong> {detail.guest.vipStatus.toUpperCase()}</p>
              <p><strong>Bed Pref:</strong> {detail.guest.preferences?.bedPreference || 'Standard'}</p>
              <p><strong>Dietary:</strong> {detail.guest.preferences?.dietaryNotes || 'None'}</p>
            </div>
            <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Users className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Reservations ({detail.reservations.length})
            </h4>
            <div className="space-y-2">
              {detail.reservations.map((r) => (
                <div key={r._id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] px-3 py-2 text-[12px] text-[var(--text-primary)]">
                  <div>
                    <span className="font-semibold text-[var(--accent-primary)]">{r.bookingRef}</span> — Room {r.roomId?.roomNumber} ({r.categoryId?.name})
                  </div>
                  <Badge status={r.status} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
