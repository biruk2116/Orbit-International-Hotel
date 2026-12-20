import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, BedDouble, Users, Maximize2, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';

export default function RoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    checkIn: searchParams.get('checkIn') || '',
    checkOut: searchParams.get('checkOut') || '',
    adults: searchParams.get('adults') || '',
    minPrice: '',
    maxPrice: '',
    search: '',
    page: 1,
  });

  useEffect(() => {
    api.get('/room-categories?activeOnly=true').then((res) => {
      setCategories(res.data?.data?.categories || []);
    }).catch(() => {});
  }, []);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== null) params.set(k, v);
      });
      params.set('limit', '9');
      const res = await api.get(`/rooms?${params.toString()}`);
      setRooms(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const resetFilters = () => {
    setFilters({ category: '', checkIn: '', checkOut: '', adults: '', minPrice: '', maxPrice: '', search: '', page: 1 });
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-ivory-300 pb-6 dark:border-navy-800">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400">
          Real-Time Inventory
        </p>
        <h1 className="mt-1.5 text-3xl font-bold text-navy-900 dark:text-ivory-100">
          Rooms & Luxury Suites
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Select your check-in and check-out dates to check live room availability and instant pricing.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="luxury-card mt-6 p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="luxury-label">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
              className="luxury-input"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="luxury-label">Check-In</label>
            <input
              type="date"
              value={filters.checkIn}
              onChange={(e) => setFilters((f) => ({ ...f, checkIn: e.target.value, page: 1 }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Check-Out</label>
            <input
              type="date"
              value={filters.checkOut}
              onChange={(e) => setFilters((f) => ({ ...f, checkOut: e.target.value, page: 1 }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Guests</label>
            <select
              value={filters.adults}
              onChange={(e) => setFilters((f) => ({ ...f, adults: e.target.value, page: 1 }))}
              className="luxury-input"
            >
              <option value="">Any</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n}+ Adults</option>
              ))}
            </select>
          </div>
          <div>
            <label className="luxury-label">Max Rate ($/Night)</label>
            <input
              type="number"
              placeholder="e.g. 600"
              value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value, page: 1 }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Search Room / View</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="301, Skyline..."
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
                className="luxury-input pl-9"
              />
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-ivory-200 pt-3 text-xs text-slate-500 dark:border-navy-800">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-gold-500" />
            {filters.checkIn && filters.checkOut
              ? `Showing real-time available rooms for ${filters.checkIn} to ${filters.checkOut}`
              : 'Showing all active rooms across Orbit International Hotel'}
          </span>
          <button onClick={resetFilters} className="font-semibold text-gold-600 hover:underline dark:text-gold-400">
            Reset Filters
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Checking live room availability..." />
        ) : rooms.length === 0 ? (
          <EmptyState
            icon={BedDouble}
            title="No rooms match your criteria"
            description="Try adjusting your dates, guest count, or price filter to view other luxury rooms."
            action={<Button onClick={resetFilters}>Clear All Filters</Button>}
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((room) => {
                const detailQuery = filters.checkIn && filters.checkOut
                  ? `?checkIn=${filters.checkIn}&checkOut=${filters.checkOut}`
                  : '';
                return (
                  <div
                    key={room._id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-white shadow-luxury transition hover:border-gold-500/60 dark:border-navy-800 dark:bg-navy-900"
                  >
                    <div className="relative h-52 overflow-hidden">
                      <img
                        src={room.effectiveImages?.[0] || '/images/room-deluxe.jpg'}
                        alt={`Room ${room.roomNumber}`}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute left-3 top-3">
                        <Badge status={room.status} />
                      </div>
                      <div className="absolute bottom-3 right-3 rounded-lg bg-navy-950/85 px-3 py-1 text-xs font-bold text-gold-300 backdrop-blur-sm">
                        ${room.effectivePrice} / night
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-gold-600 dark:text-gold-400">
                            {room.categoryId?.name}
                          </p>
                          <h3 className="text-lg font-bold text-navy-900 dark:text-ivory-100">
                            Suite / Room {room.roomNumber}
                          </h3>
                        </div>
                        <span className="rounded-md bg-ivory-200 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-navy-800 dark:text-slate-300">
                          Floor {room.floor}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {room.viewType} • {room.categoryId?.bedType}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(room.effectiveAmenities || []).slice(0, 3).map((am) => (
                          <span
                            key={am}
                            className="rounded-full bg-ivory-100 px-2.5 py-0.5 text-[11px] text-slate-600 dark:bg-navy-800 dark:text-slate-300"
                          >
                            {am}
                          </span>
                        ))}
                      </div>

                      <div className="mt-auto flex items-center justify-between border-t border-ivory-200 pt-4 text-xs text-slate-500 dark:border-navy-800">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" /> {room.categoryId?.maxAdults} Adults
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Maximize2 className="h-3.5 w-3.5" /> {room.categoryId?.sizeSqm} m²
                          </span>
                        </div>
                        <Link
                          to={`/rooms/${room._id}${detailQuery}`}
                          className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:text-gold-600 dark:text-gold-400"
                        >
                          Details & Book <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination
              pagination={pagination}
              onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            />
          </>
        )}
      </div>
    </div>
  );
}
