import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, ExternalLink } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';

export default function AdminNotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const [category, setCategory] = useState('all');

  const filtered =
    category === 'all'
      ? notifications
      : notifications.filter((n) => (n.type || 'system').includes(category));

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Alert Center"
        title="System Notifications"
        subtitle={`${unreadCount} unread administrative or operational alerts`}
        actions={
          unreadCount > 0 && (
            <Button size="sm" variant="gold" icon={CheckCheck} onClick={markAllAsRead}>
              Mark All Read
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'all', label: 'All Alerts' },
          { id: 'system', label: 'System & Security' },
          { id: 'reservation', label: 'Reservations' },
          { id: 'maintenance', label: 'Maintenance' },
          { id: 'payment', label: 'Payments' },
        ].map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
              category === cat.id
                ? 'bg-[var(--accent-primary)] text-[#101114]'
                : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="luxury-card divide-y divide-[var(--border-color)]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-[12.5px] text-[var(--text-secondary)]">
            <Bell className="mx-auto mb-2 h-6 w-6 opacity-40" />
            No notifications match this category.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n._id}
              className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                !n.isRead ? 'bg-[#B8965A]/5 dark:bg-[#D4AF72]/10' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={n.isRead ? 'neutral' : 'gold'}>
                    {(n.type || 'system').replace(/_/g, ' ')}
                  </Badge>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">{n.title}</p>
                <p className="text-[12px] text-[var(--text-secondary)]">{n.message}</p>
              </div>
              <div className="flex items-center gap-2">
                {n.link && (
                  <Link
                    to={n.link}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
                {!n.isRead && (
                  <Button size="sm" variant="secondary" icon={Check} onClick={() => markAsRead(n._id)}>
                    Mark Read
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
