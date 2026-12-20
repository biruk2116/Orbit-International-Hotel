import { useCallback, useEffect, useState } from 'react';
import { Star, MessageSquarePlus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ReviewsPage() {
  const { isAuthenticated } = useAuth();
  const { addToast } = useSocket();
  const [reviews, setReviews] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({ averageRating: 0, totalReviews: 0 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    categoryId: '',
    rating: 5,
    title: '',
    comment: '',
  });

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/reviews?limit=25');
      setReviews(res.data?.data || []);
      if (res.data?.stats) setStats(res.data.stats);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
    api.get('/room-categories').then((res) => setCategories(res.data?.data?.categories || [])).catch(() => {});
  }, [loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/reviews', form);
      setForm({ categoryId: '', rating: 5, title: '', comment: '' });
      addToast({ title: 'Review Published', message: 'Thank you for rating your stay!', type: 'success' });
      loadReviews();
    } catch (err) {
      addToast({ title: 'Could not submit review', message: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory-300 pb-6 dark:border-navy-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400">
            Guest Impressions
          </p>
          <h1 className="mt-1.5 text-3xl font-bold text-navy-900 dark:text-ivory-100">
            Ratings & Verified Reviews
          </h1>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-ivory-300 bg-white px-5 py-3 dark:border-navy-700 dark:bg-navy-900">
          <Star className="h-6 w-6 fill-gold-500 text-gold-500" />
          <div>
            <p className="text-xl font-bold text-navy-900 tabular-nums dark:text-ivory-100">
              {stats.averageRating} / 5.0
            </p>
            <p className="text-xs text-slate-500">{stats.totalReviews} verified guest reviews</p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {loading ? (
            <LoadingSpinner label="Loading guest reviews..." />
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="luxury-card p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-gold-500">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-gold-500" />
                    ))}
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-navy-900 dark:text-ivory-100">{rev.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {rev.comment}
                </p>
                <p className="mt-3 text-xs font-semibold text-navy-800 dark:text-gold-300">
                  — {rev.guestId?.firstName} {rev.guestId?.lastName}
                  {rev.categoryId?.name ? ` • ${rev.categoryId.name}` : ''}
                </p>
                {rev.staffResponse && (
                  <div className="mt-4 rounded-xl border border-ivory-300 bg-ivory-100 p-3.5 text-xs dark:border-navy-700 dark:bg-navy-800">
                    <span className="font-bold text-gold-700 dark:text-gold-400">Hotel Management Response: </span>
                    <span className="text-slate-600 dark:text-slate-300">{rev.staffResponse}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div>
          <div className="luxury-card sticky top-24 p-6">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-5 w-5 text-gold-500" />
              <h3 className="text-base font-bold text-navy-900 dark:text-ivory-100">Share Your Experience</h3>
            </div>
            {!isAuthenticated ? (
              <p className="mt-3 text-sm text-slate-500">
                Please sign in to submit a verified guest rating and review.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="luxury-label">Room Category (Optional)</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="luxury-input"
                  >
                    <option value="">General Hotel Experience</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="luxury-label">Rating</label>
                  <select
                    value={form.rating}
                    onChange={(e) => setForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                    className="luxury-input"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="luxury-label">Headline</label>
                  <input
                    required
                    minLength={3}
                    placeholder="Memorable hospitality..."
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    className="luxury-input"
                  />
                </div>
                <div>
                  <label className="luxury-label">Review</label>
                  <textarea
                    required
                    minLength={10}
                    rows={4}
                    placeholder="Tell us about your room, dining, and service..."
                    value={form.comment}
                    onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                    className="luxury-input"
                  />
                </div>
                <Button type="submit" variant="gold" loading={submitting} className="w-full">
                  Publish Review
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
