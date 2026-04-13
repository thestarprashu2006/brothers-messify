import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Clock, CreditCard, CalendarCheck, Info, CheckCheck } from "lucide-react";
import { format } from "date-fns";
import PageHeader from "@/components/shared/PageHeader";
import GlassCard from "@/components/shared/GlassCard";
import EmptyState from "@/components/shared/EmptyState";
import { CardSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";

const typeIcons = {
  expiry_warning: Clock,
  payment_reminder: CreditCard,
  attendance: CalendarCheck,
  general: Info,
};

export default function StudentNotifications() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["my-notifications", user?.email],
    queryFn: () => base44.entities.Notification.filter({ student_email: user.email }, "-created_date", 50),
    enabled: !!user?.email,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.Notification.update(id, { is_read: true });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-notifications"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const unread = notifications?.filter(n => !n.is_read) || [];
      await Promise.all(unread.map(n => base44.entities.Notification.update(n.id, { is_read: true })));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-notifications"] }),
  });

  if (isLoading) {
    return (
      <div className="space-y-6 pb-20 md:pb-6">
        <PageHeader title="Notifications" icon={Bell} />
        {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
      </div>
    );
  }

  const unreadCount = notifications?.filter(n => !n.is_read).length || 0;

  return (
    <div className="space-y-4 pb-20 md:pb-6">
      <PageHeader
        title="Notifications"
        icon={Bell}
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"}
        actions={
          unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl text-xs"
              onClick={() => markAllReadMutation.mutate()}
            >
              <CheckCheck className="w-3 h-3 mr-1" />
              Mark all read
            </Button>
          )
        }
      />

      {!notifications?.length ? (
        <EmptyState icon={Bell} title="No Notifications" description="You're all caught up!" />
      ) : (
        <div className="space-y-3">
          {notifications.map((notif, i) => {
            const Icon = typeIcons[notif.type] || Info;
            return (
              <GlassCard
                key={notif.id}
                delay={i * 0.05}
                className={`cursor-pointer ${!notif.is_read ? "border-l-4 border-l-primary" : "opacity-70"}`}
                onClick={() => !notif.is_read && markReadMutation.mutate(notif.id)}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    !notif.is_read ? "bg-primary/10" : "bg-muted"
                  }`}>
                    <Icon className={`w-5 h-5 ${!notif.is_read ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm">{notif.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">{notif.message}</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      {notif.created_date ? format(new Date(notif.created_date), "MMM dd, h:mm a") : ""}
                    </p>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}