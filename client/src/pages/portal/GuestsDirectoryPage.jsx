import { useCallback, useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Guest Profiles &amp; Loyalty
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">Guests Directory</h2>
        </div>
        <div className="relative w-64 sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="luxury-input h-8 pl-9"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading guest profiles..." />
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Nationality / ID</th>
                  <th className="px-4 py-3">VIP Tier</th>
                  <th className="px-4 py-3">Stays / Spent</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {guests.map((g) => (
                  <tr key={g._id} className="hover:bg-[var(--bg-secondary)]/60">
                    <td className="px-4 py-3 font-semibold">{g.firstName} {g.lastName}</td>
                    <td className="px-4 py-3 text-xs">
                      <p>{g.email}</p>
                      <p className="text-slate-500">{g.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{g.nationality} • {g.idNumber || 'No ID on file'}</td>
                    <td className="px-4 py-3"><Badge variant="gold">{g.vipStatus}</Badge></td>
                    <td className="px-4 py-3 text-xs tabular-nums">{g.totalStays} stays • ${g.totalSpent?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openDetail(g._id)} className="text-xs font-semibold text-gold-600 hover:underline">
                        View History
                      </button>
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
      )}

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.guest.firstName} ${detail.guest.lastName}` : ''}
        subtitle={detail?.guest.email}
      >
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-secondary)] p-4 text-xs">
              <p><strong>Phone:</strong> {detail.guest.phone}</p>
              <p><strong>VIP Tier:</strong> {detail.guest.vipStatus.toUpperCase()}</p>
              <p><strong>Bed Pref:</strong> {detail.guest.preferences?.bedPreference || 'Standard'}</p>
              <p><strong>Dietary:</strong> {detail.guest.preferences?.dietaryNotes || 'None'}</p>
            </div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              <Users className="h-3.5 w-3.5 text-gold-500" /> Reservation History ({detail.reservations.length})
            </h4>
            <div className="space-y-2">
              {detail.reservations.map((r) => (
                <div key={r._id} className="flex items-center justify-between rounded-lg border border-ivory-200 px-3 py-2 text-xs dark:border-navy-800">
                  <div>
                    <span className="font-bold">{r.bookingRef}</span> — Room {r.roomId?.roomNumber} ({r.categoryId?.name})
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
