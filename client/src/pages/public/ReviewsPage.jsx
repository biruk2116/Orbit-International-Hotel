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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-color)] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
            Guest Impressions
          </p>
          <h1 className="type-section-heading mt-1.5 text-[var(--text-primary)]">
            Ratings &amp; Verified Reviews
          </h1>
        </div>
        <div className="luxury-card flex items-center gap-3 px-4 py-2.5">
          <Star className="h-5 w-5 fill-current text-[var(--accent-primary)]" />
          <div>
            <p className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
              {stats.averageRating} / 5.0
            </p>
            <p className="text-xs text-[var(--text-secondary)]">{stats.totalReviews} verified guest reviews</p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {loading ? (
            <LoadingSpinner label="Loading guest reviews..." />
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="luxury-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[var(--accent-primary)]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="mt-2.5 text-[15px] font-semibold text-[var(--text-primary)]">{rev.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {rev.comment}
                </p>
                <p className="mt-3 text-xs font-semibold text-[var(--text-primary)]">
                  — {rev.guestId?.firstName} {rev.guestId?.lastName}
                  {rev.categoryId?.name ? ` • ${rev.categoryId.name}` : ''}
                </p>
                {rev.staffResponse && (
                  <div className="mt-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs">
                    <span className="font-semibold text-[var(--accent-primary)]">Hotel Management Response: </span>
                    <span className="text-[var(--text-secondary)]">{rev.staffResponse}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div>
          <div className="luxury-card sticky top-24 p-5">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-[var(--accent-primary)]" />
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Share Your Experience</h3>
            </div>
            {!isAuthenticated ? (
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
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
