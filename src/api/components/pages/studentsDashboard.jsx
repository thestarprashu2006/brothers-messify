import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { QrCode, Clock, CalendarCheck, CreditCard, Lock, Sparkles } from "lucide-react";
import { format, differenceInDays, isPast } from "date-fns";
import GlassCard from "@/components/shared/GlassCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { CardSkeleton } from "@/components/shared/LoadingSkeleton";
import QRDisplay from "@/components/student/QRDisplay";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function StudentDashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: profiles, isLoading: profileLoading } = useQuery({
    queryKey: ["my-profile", user?.email],
    queryFn: () => base44.entities.StudentProfile.filter({ user_email: user.email }),
    enabled: !!user?.email,
  });

  const profile = profiles?.[0];

  const { data: todayAttendance } = useQuery({
    queryKey: ["today-attendance", profile?.id],
    queryFn: () => base44.entities.Attendance.filter({
      student_profile_id: String(profile.id),
      date: format(new Date(), "yyyy-MM-dd"),
    }),
    enabled: !!profile?.id,
  });

  const { data: allAttendance } = useQuery({
    queryKey: ["my-attendance", profile?.id],
    queryFn: () => base44.entities.Attendance.filter({ student_profile_id: String(profile.id) }),
    enabled: !!profile?.id,
  });

  if (profileLoading) {
    return (
      <div className="space-y-6">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mb-6"
        >
          <Sparkles className="w-10 h-10 text-primary" />
        </motion.div>
        <h2 className="text-2xl font-heading font-bold mb-2">Welcome to MessPro!</h2>
        <p className="text-muted-foreground mb-6 max-w-sm">Complete your profile to get started with your mess membership.</p>
        <Link to="/profile">
          <Button className="bg-gradient-to-r from-primary to-accent text-white px-8 py-3 rounded-xl font-semibold">
            Complete Profile
          </Button>
        </Link>
      </div>
    );
  }

  const isPaid = profile.payment_status === "paid";
  const isQrVisible = profile.payment_status === "unpaid_qr_visible";
  const isExpired = profile.plan_expiry ? isPast(new Date(profile.plan_expiry + "T23:59:59")) : false;
  const isActive = isPaid && !isExpired;
  const canSeeQR = isActive || (isQrVisible && !isExpired);
  const daysLeft = profile.plan_expiry ? Math.max(0, differenceInDays(new Date(profile.plan_expiry), new Date())) : 0;
  const totalDays = profile.plan_expiry ? differenceInDays(new Date(profile.plan_expiry), new Date(profile.created_date || new Date())) : 1;
  const progressPercent = totalDays > 0 ? Math.min(100, Math.max(0, (daysLeft / totalDays) * 100)) : 0;
  const markedToday = todayAttendance?.length > 0;

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Profile Card */}
      <GlassCard className="relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/20 to-accent/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden flex-shrink-0">
            {profile.photo_url ? (
              <img src={profile.photo_url} alt={profile.full_name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-bold text-white">{profile.full_name?.[0]?.toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-heading font-bold truncate">{profile.full_name}</h2>
            <p className="text-sm text-muted-foreground">{profile.roll_number || "No ID"}</p>
            <div className="flex items-center gap-2 mt-1">
              <StatusBadge status={profile.payment_status || "unpaid"} />
              {isActive && <StatusBadge status="active" />}
              {isQrVisible && <StatusBadge status="unpaid_qr_visible" />}
              {isExpired && isPaid && <StatusBadge status="expired" />}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <GlassCard className="!p-4 text-center" delay={0.1}>
          <CreditCard className="w-5 h-5 text-primary mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Plan</p>
          <p className="font-heading font-bold text-sm truncate">{profile.selected_plan_name || "None"}</p>
        </GlassCard>
        <GlassCard className="!p-4 text-center" delay={0.15}>
          <Clock className="w-5 h-5 text-accent mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Days Left</p>
          <p className="font-heading font-bold text-sm">{isActive ? daysLeft : "—"}</p>
        </GlassCard>
        <GlassCard className="!p-4 text-center" delay={0.2}>
          <CalendarCheck className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Attendance</p>
          <p className="font-heading font-bold text-sm">{allAttendance?.length || 0} days</p>
        </GlassCard>
        <GlassCard className="!p-4 text-center" delay={0.25}>
          <CalendarCheck className="w-5 h-5 text-amber-500 mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Today</p>
          <p className="font-heading font-bold text-sm">{markedToday ? "Present" : "Not yet"}</p>
        </GlassCard>
      </div>

      {/* Expiry Progress */}
      {isActive && (
        <GlassCard delay={0.3}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium">Plan Expiry</p>
            <p className="text-xs text-muted-foreground">
              {profile.plan_expiry ? format(new Date(profile.plan_expiry), "MMM dd, yyyy") : "—"}
            </p>
          </div>
          <Progress value={progressPercent} className="h-2" />
          <p className="text-xs text-muted-foreground mt-2">{daysLeft} days remaining</p>
        </GlassCard>
      )}

      {/* QR Code Section */}
      {canSeeQR ? (
        <div className="space-y-2">
          {isQrVisible && (
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-sm">
              <span className="text-base">⚠️</span>
              <span className="font-medium">Payment pending — QR enabled by admin. Please pay to continue.</span>
            </div>
          )}
          <QRDisplay profile={profile} />
        </div>
      ) : (
        <GlassCard delay={0.4} className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="font-heading font-semibold text-lg mb-1">QR Code Locked</h3>
          <p className="text-sm text-muted-foreground mb-4">Activate your membership to access your QR code for attendance.</p>
          <Link to="/plans">
            <Button className="bg-gradient-to-r from-primary to-accent text-white rounded-xl">
              View Plans
            </Button>
          </Link>
        </GlassCard>
      )}
    </div>
  );
}