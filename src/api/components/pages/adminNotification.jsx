import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Bell, Send, Users, Clock, CreditCard, Plus, X } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import PageHeader from "@/components/shared/PageHeader";
import GlassCard from "@/components/shared/GlassCard";
import EmptyState from "@/components/shared/EmptyState";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";

export default function AdminNotifications() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("general");
  const [target, setTarget] = useState("all");

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: () => base44.entities.Notification.list("-created_date", 100),
  });

  const { data: students } = useQuery({
    queryKey: ["admin-students"],
    queryFn: () => base44.entities.StudentProfile.list("-created_date", 200),
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      let targets = [];
      if (target === "all") {
        targets = students || [];
      } else if (target === "unpaid") {
        targets = (students || []).filter(s => s.payment_status !== "paid");
      } else if (target === "expiring") {
        targets = (students || []).filter(s => {
          if (!s.plan_expiry) return false;
          const daysLeft = differenceInDays(new Date(s.plan_expiry), new Date());
          return daysLeft >= 0 && daysLeft <= 3;
        });
      }

      await Promise.all(targets.map(s =>
        base44.entities.Notification.create({
          student_email: s.user_email,
          title,
          message,
          type,
          is_read: false,
        })
      ));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      toast({ title: "Notifications Sent!" });
      setShowForm(false);
      setTitle("");
      setMessage("");
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        icon={Bell}
        subtitle="Send and manage student notifications"
        actions={
          <Button
            onClick={() => setShowForm(!showForm)}
            className="bg-gradient-to-r from-primary to-accent text-white rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            Send New
          </Button>
        }
      />

      {/* Send Form */}
      {showForm && (
        <GlassCard animate={false}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold">Send Notification</h3>
            <button onClick={() => setShowForm(false)} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Type</label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="payment_reminder">Payment Reminder</SelectItem>
                    <SelectItem value="expiry_warning">Expiry Warning</SelectItem>
                    <SelectItem value="attendance">Attendance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Target</label>
                <Select value={target} onValueChange={setTarget}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Students</SelectItem>
                    <SelectItem value="unpaid">Unpaid Students</SelectItem>
                    <SelectItem value="expiring">Expiring Soon (3 days)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Notification title"
              className="rounded-xl"
            />
            <Textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Notification message"
              className="rounded-xl"
              rows={3}
            />
            <Button
              onClick={() => sendMutation.mutate()}
              disabled={sendMutation.isPending || !title || !message}
              className="bg-gradient-to-r from-primary to-accent text-white rounded-xl"
            >
              <Send className="w-4 h-4 mr-2" />
              {sendMutation.isPending ? "Sending..." : "Send Notification"}
            </Button>
          </div>
        </GlassCard>
      )}

      {/* Notification History */}
      <GlassCard delay={0.1}>
        <h3 className="font-heading font-semibold mb-4">Sent Notifications</h3>
        {isLoading ? (
          <TableSkeleton rows={5} />
        ) : !notifications?.length ? (
          <EmptyState icon={Bell} title="No Notifications" description="Send your first notification to students." />
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {notifications.map((notif) => (
              <div key={notif.id} className="flex items-start gap-3 p-3 rounded-xl bg-muted/30">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  {notif.type === "payment_reminder" ? <CreditCard className="w-4 h-4 text-primary" /> :
                   notif.type === "expiry_warning" ? <Clock className="w-4 h-4 text-amber-500" /> :
                   <Bell className="w-4 h-4 text-primary" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm truncate">{notif.title}</p>
                    {notif.is_read && <span className="text-xs text-muted-foreground">Read</span>}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">{notif.message}</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    {notif.student_email} • {notif.created_date ? format(new Date(notif.created_date), "MMM dd, h:mm a") : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}