import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Calendar, Users, BedDouble, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function RoomDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToast } = useSocket();

  const [room, setRoom] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [livePreview, setLivePreview] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const [form, setForm] = useState(() => {
    const today = new Date();
    const out = new Date(today);
    out.setDate(out.getDate() + 2);
    return {
      checkIn: searchParams.get('checkIn') || today.toISOString().slice(0, 10),
      checkOut: searchParams.get('checkOut') || out.toISOString().slice(0, 10),
      adults: 2,
      children: 0,
      specialRequests: '',
    };
  });

  useEffect(() => {
    setLoading(true);
    api.get(`/rooms/${id}`)
      .then((res) => {
        setRoom(res.data?.data?.room || null);
        setUpcoming(res.data?.data?.upcomingReservations || []);
      })
      .catch(() => setRoom(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id || !form.checkIn || !form.checkOut) return;
    api
      .get(`/reservations/preview?roomId=${id}&checkIn=${form.checkIn}&checkOut=${form.checkOut}`)
      .then((res) => setLivePreview(res.data?.data || null))
      .catch(() => setLivePreview(null));
  }, [id, form.checkIn, form.checkOut]);

  const pricing = useMemo(() => {
    if (livePreview?.pricing) {
      const p = livePreview.pricing;
      return {
        nights: p.nights,
        roomCharges: p.roomCharges,
        fees: p.feesAmount || 0,
        tax: p.taxAmount || 0,
        taxRate: p.taxRate ?? 0.12,
        total: p.totalAmount,
        validDates: new Date(form.checkOut) > new Date(form.checkIn),
      };
    }
    if (!room) return { nights: 1, roomCharges: 0, fees: 0, tax: 0, taxRate: 0.12, total: 0 };
    const start = new Date(form.checkIn);
    const end = new Date(form.checkOut);
    const nights = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) || 1);
    const roomCharges = nights * room.effectivePrice;
    const fees = Number((roomCharges * 0.05).toFixed(2));
    const tax = Number((roomCharges * 0.12).toFixed(2));
    const total = Number((roomCharges + fees + tax).toFixed(2));
    return { nights, roomCharges, fees, tax, taxRate: 0.12, total, validDates: end > start };
  }, [room, livePreview, form.checkIn, form.checkOut]);

  const hasConflict = useMemo(() => {
    if (!form.checkIn || !form.checkOut) return false;
    const s = new Date(form.checkIn);
    const e = new Date(form.checkOut);
    return upcoming.some((u) => new Date(u.checkIn) < e && new Date(u.checkOut) > s);
  }, [upcoming, form.checkIn, form.checkOut]);

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      addToast({ title: 'Sign in required', message: 'Please sign in or register to complete your reservation.', type: 'info' });
      navigate('/login', { state: { from: `/rooms/${id}` } });
      return;
    }
    if (!pricing.validDates) {
      addToast({ title: 'Invalid Dates', message: 'Check-out date must be after check-in.', type: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/reservations', {
        roomId: room._id,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        adults: Number(form.adults),
        children: Number(form.children),
        specialRequests: form.specialRequests,
        source: 'online',
      });
      setConfirmation(res.data?.data?.reservation);
      addToast({ title: 'Reservation Confirmed', message: 'Your stay at Orbit International is confirmed!', type: 'success' });
    } catch (err) {
      addToast({ title: 'Reservation Error', message: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading suite details..." />;
  if (!room) return <div className="p-12 text-center">Room not found.</div>;

  const images = room.effectiveImages?.length ? room.effectiveImages : ['/images/room-deluxe.jpg'];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/rooms"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Rooms & Suites
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Left Gallery & Details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="luxury-card overflow-hidden">
            <div className="relative h-80 sm:h-[420px]">
              <img
                src={images[activeImage] || images[0]}
                alt={`Room ${room.roomNumber}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 flex gap-2">
                <Badge status={room.status} />
                <Badge variant="gold">Floor {room.floor}</Badge>
              </div>
            </div>
            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto p-4">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      activeImage === i ? 'border-gold-500' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="luxury-card p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
              {room.categoryId?.name}
            </p>
            <h1 className="type-section-heading mt-1 text-[var(--text-primary)]">
              Room {room.roomNumber} — {room.viewType}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {room.description || room.categoryId?.description}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[var(--border-color)] py-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Nightly Rate</p>
                <p className="text-lg font-bold text-[var(--text-primary)]">${room.effectivePrice}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Size</p>
                <p className="text-lg font-bold text-[var(--text-primary)]">{room.categoryId?.sizeSqm} m²</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Bed Configuration</p>
                <p className="text-sm font-bold text-[var(--text-primary)]">{room.categoryId?.bedType}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Capacity</p>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {room.categoryId?.maxAdults} Adults, {room.categoryId?.maxChildren} Kids
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900 dark:text-ivory-100">
                Suite Amenities
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {(room.effectiveAmenities || []).map((am) => (
                  <div key={am} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <CheckCircle2 className="h-4 w-4 text-gold-500" />
                    <span>{am}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Booking Widget */}
        <div>
          <form onSubmit={handleReserve} className="luxury-card sticky top-24 p-6">
            <div className="flex items-baseline justify-between border-b border-[var(--border-color)] pb-4">
              <div>
                <span className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                  ${room.effectivePrice}
                </span>
                <span className="text-xs text-[var(--text-secondary)]"> / night</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                <Sparkles className="h-3.5 w-3.5" /> Best Rate Direct
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="luxury-label flex items-center gap-1"><Calendar className="h-3 w-3" /> Check-In</label>
                  <input
                    type="date"
                    required
                    value={form.checkIn}
                    onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))}
                    className="luxury-input"
                  />
                </div>
                <div>
                  <label className="luxury-label flex items-center gap-1"><Calendar className="h-3 w-3" /> Check-Out</label>
                  <input
                    type="date"
                    required
                    value={form.checkOut}
                    onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))}
                    className="luxury-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="luxury-label flex items-center gap-1"><Users className="h-3 w-3" /> Adults</label>
                  <select
                    value={form.adults}
                    onChange={(e) => setForm((f) => ({ ...f, adults: e.target.value }))}
                    className="luxury-input"
                  >
                    {Array.from({ length: room.categoryId?.maxAdults || 2 }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>{i + 1}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="luxury-label">Children</label>
                  <select
                    value={form.children}
                    onChange={(e) => setForm((f) => ({ ...f, children: e.target.value }))}
                    className="luxury-input"
                  >
                    {[0, 1, 2, 3].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="luxury-label">Special Preferences</label>
                <textarea
                  rows={2}
                  placeholder="Late check-in, pillow preference, airport transfer..."
                  value={form.specialRequests}
                  onChange={(e) => setForm((f) => ({ ...f, specialRequests: e.target.value }))}
                  className="luxury-input"
                />
              </div>

              {hasConflict && (
                <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                  This room already has a reservation overlapping these dates. Please choose different dates or another room.
                </div>
              )}

              {['maintenance', 'out_of_service'].includes(room.status) && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-700">
                  This room is currently out of service and cannot be booked.
                </div>
              )}

              <div className="space-y-2 rounded-xl bg-[var(--bg-secondary)] p-4 text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>${room.effectivePrice} × {pricing.nights} night(s)</span>
                  <span className="tabular-nums">${pricing.roomCharges.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Hospitality Service Fees</span>
                  <span className="tabular-nums">${pricing.fees.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Taxes ({Math.round((pricing.taxRate ?? 0.12) * 100)}%)</span>
                  <span className="tabular-nums">${pricing.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-[var(--border-color)] pt-2 font-bold text-[var(--text-primary)]">
                  <span>Total Before Confirmation</span>
                  <span className="tabular-nums">${pricing.total.toFixed(2)}</span>
                </div>
              </div>

              <Button
                type="submit"
                variant="gold"
                size="lg"
                loading={submitting}
                disabled={hasConflict || ['maintenance', 'out_of_service'].includes(room.status) || !pricing.validDates}
                className="w-full"
              >
                {isAuthenticated ? 'Confirm Reservation' : 'Sign In to Reserve'}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Booking Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmation)}
        onClose={() => {
          setConfirmation(null);
          navigate('/guest/bookings');
        }}
        title="Reservation Confirmed"
        subtitle="Your Orbit International Hotel stay has been scheduled"
      >
        {confirmation && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div>
                <p className="text-sm font-bold">Booking Reference: {confirmation.bookingRef}</p>
                <p className="text-xs">An itemized folio has been created for your stay.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Room</p>
                <p className="font-semibold">Room {room.roomNumber} ({room.categoryId?.name})</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Amount</p>
                <p className="font-semibold">${confirmation.totalAmount?.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Check-In</p>
                <p className="font-semibold">{new Date(confirmation.checkIn).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Check-Out</p>
                <p className="font-semibold">{new Date(confirmation.checkOut).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setConfirmation(null)}>
                Close
              </Button>
              <Button variant="primary" icon={BedDouble} onClick={() => navigate('/guest/bookings')}>
                View My Bookings
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
