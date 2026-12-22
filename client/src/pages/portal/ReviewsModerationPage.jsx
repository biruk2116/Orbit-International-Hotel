import { useCallback, useEffect, useState } from 'react';
import { Star, MessageSquareReply } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ReviewsModerationPage() {
  const { addToast } = useSocket();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/reviews?includeUnpublished=true&limit=30');
      setReviews(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const submitReply = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    await api.patch(`/reviews/${replyTarget._id}`, { staffResponse: replyText });
    addToast({ title: 'Response Posted', message: 'Management reply saved.', type: 'success' });
    setReplyTarget(null);
    loadReviews();
  };

  const togglePublish = async (rev) => {
    await api.patch(`/reviews/${rev._id}`, { isPublished: !rev.isPublished });
    loadReviews();
  };

  return (
    <div className="space-y-4">
      <div className="border-b border-[var(--border-color)] pb-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
          Reputation
        </p>
        <h2 className="type-dashboard-title mt-0.5 text-[var(--text-primary)]">Guest Reviews</h2>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading guest reviews..." />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev._id} className="luxury-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex text-[var(--accent-primary)]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {rev.guestId?.firstName} {rev.guestId?.lastName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={rev.isPublished ? 'success' : 'neutral'}>
                    {rev.isPublished ? 'Published' : 'Hidden'}
                  </Badge>
                  <Button size="sm" variant="secondary" onClick={() => togglePublish(rev)}>
                    {rev.isPublished ? 'Hide' : 'Publish'}
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={MessageSquareReply}
                    onClick={() => { setReplyTarget(rev); setReplyText(rev.staffResponse || ''); }}
                  >
                    Reply
                  </Button>
                </div>
              </div>
              <h4 className="mt-2 text-[13px] font-semibold text-[var(--text-primary)]">{rev.title}</h4>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">{rev.comment}</p>
              {rev.staffResponse && (
                <p className="mt-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-[12px] text-[var(--text-primary)]">
                  <strong>Reply:</strong> {rev.staffResponse}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={Boolean(replyTarget)} onClose={() => setReplyTarget(null)} title="Respond to Guest Review" maxWidth="max-w-md">
        <form onSubmit={submitReply} className="space-y-4">
          <textarea
            required
            rows={4}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write an executive hospitality response..."
            className="luxury-input"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReplyTarget(null)}>Cancel</Button>
            <Button type="submit" variant="gold">Save Response</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
