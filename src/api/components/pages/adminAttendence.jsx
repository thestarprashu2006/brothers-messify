import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  CalendarCheck, QrCode, CheckCircle2, User, Search,
  Filter, Download, Mail, ChevronDown, ChevronUp, X
} from "lucide-react";
import { format } from "date-fns";
import PageHeader from "@/components/shared/PageHeader";
import GlassCard from "@/components/shared/GlassCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import ManualAttendanceScanner from "@/components/admin/ManualAttendanceScanner";

export default function AdminAttendance() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showScanner, setShowScanner] = useState(false);
  const today = format(new Date(), "yyyy-MM-dd");

  // Filters
  const [searchName, setSearchName] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterPlan, setFilterPlan] = useState("");
  const [sortDir, setSortDir] = useState("desc");

  // Email notification state
  const [emailStudent, setEmailStudent] = useState(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  const { data: todayAttendance, isLoading: todayLoading } = useQuery({
    queryKey: ["admin-today-attendance"],
    queryFn: () => base44.entities.Attendance.filter({ date: today }, "-created_date", 200),
  });

  const { data: allAttendance, isLoading: historyLoading } = useQuery({
    queryKey: ["admin-all-attendance"],
    queryFn: () => base44.entities.Attendance.list("-date", 500),
  });

  // Unique plan types for filter dropdown
  const planTypes = useMemo(() => {
    if (!allAttendance) return [];
    const plans = [...new Set(allAttendance.map(a => a.plan_name).filter(Boolean))];
    return plans.sort();
  }, [allAttendance]);

  // Filtered + sorted history (all records, not just past)
  const filteredHistory = useMemo(() => {
    let records = allAttendance || [];
    if (searchName.trim()) {
      const q = searchName.toLowerCase();
      records = records.filter(a =>
        a.student_name?.toLowerCase().includes(q) ||
        a.student_email?.toLowerCase().includes(q)
      );
    }
    if (filterDate) {
      records = records.filter(a => a.date === filterDate);
    }
    if (filterPlan) {
      records = records.filter(a => a.plan_name === filterPlan);
    }
    records = [...records].sort((a, b) => {
      const cmp = a.date > b.date ? 1 : a.date < b.date ? -1 : 0;
      return sortDir === "desc" ? -cmp : cmp;
    });
    return records;
  }, [allAttendance, searchName, filterDate, filterPlan, sortDir]);

  const clearFilters = () => {
    setSearchName("");
    setFilterDate("");
    setFilterPlan("");
  };

  const hasFilters = searchName || filterDate || filterPlan;

  const sendEmailNotification = async (att) => {
    setSendingEmail(true);
    try {
      await base44.integrations.Core.SendEmail({
        to: att.student_email,
        subject: "Attendance Confirmed — Mess Management",
        body: `Hi ${att.student_name},\n\nYour attendance has been successfully recorded.\n\nDate: ${att.date}\nTime: ${att.time}\nPlan: ${att.plan_name || "—"}\n\nThank you!\nMess Management Team`,
      });
      toast({ title: "Email Sent", description: `Notification sent to ${att.student_email}` });
    } catch (e) {
      toast({ title: "Failed", description: "Could not send email.", variant: "destructive" });
    } finally {
      setSendingEmail(false);
      setEmailStudent(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        icon={CalendarCheck}
        subtitle={`${todayAttendance?.length || 0} present today`}
        actions={
          <Button
            onClick={() => setShowScanner(true)}
            className="bg-gradient-to-r from-primary to-accent text-white rounded-xl"
          >
            <QrCode className="w-4 h-4 mr-2" />
            Mark Attendance
          </Button>
        }
      />

      {/* Scanner */}
      {showScanner && (
        <ManualAttendanceScanner
          onClose={() => setShowScanner(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["admin-today-attendance"] });
            queryClient.invalidateQueries({ queryKey: ["admin-all-attendance"] });
          }}
        />
      )}

      {/* Today's Attendance */}
      <GlassCard animate={false}>
        <h3 className="font-heading font-semibold mb-4">Today — {format(new Date(), "EEEE, MMM dd")}</h3>
        {todayLoading ? (
          <TableSkeleton rows={5} />
        ) : !todayAttendance?.length ? (
          <p className="text-sm text-muted-foreground text-center py-8">No attendance marked yet today.</p>
        ) : (
          <div className="space-y-2">
            {todayAttendance.map((att, i) => (
              <motion.div
                key={att.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{att.student_name}</p>
                  <p className="text-xs text-muted-foreground">{att.plan_name || "—"}</p>
                </div>
                <div className="text-right flex items-center gap-2">
                  <div>
                    <p className="text-sm font-medium">{att.time}</p>
                    <StatusBadge status="present" />
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground hover:text-primary"
                    title="Send email notification"
                    onClick={() => sendEmailNotification(att)}
                    disabled={sendingEmail}
                  >
                    <Mail className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Attendance History with Filters */}
      <GlassCard delay={0.1} animate={false}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="font-heading font-semibold">Attendance History</h3>
          <p className="text-sm text-muted-foreground">{filteredHistory.length} records</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-4">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search student..."
              value={searchName}
              onChange={e => setSearchName(e.target.value)}
              className="pl-9 rounded-xl h-9"
            />
          </div>
          <Input
            type="date"
            value={filterDate}
            onChange={e => setFilterDate(e.target.value)}
            className="rounded-xl h-9 w-auto"
          />
          <select
            value={filterPlan}
            onChange={e => setFilterPlan(e.target.value)}
            className="rounded-xl h-9 border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">All Plans</option>
            {planTypes.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl h-9 gap-1"
            onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")}
          >
            {sortDir === "desc" ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            Date
          </Button>
          {hasFilters && (
            <Button variant="ghost" size="sm" className="rounded-xl h-9 text-muted-foreground" onClick={clearFilters}>
              <X className="w-4 h-4 mr-1" /> Clear
            </Button>
          )}
        </div>

        {/* Table */}
        {historyLoading ? (
          <TableSkeleton rows={6} />
        ) : !filteredHistory.length ? (
          <EmptyState icon={CalendarCheck} title="No Records Found" description="Try adjusting your filters." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 text-muted-foreground">
                  <th className="text-left px-4 py-3 font-medium">Student</th>
                  <th className="text-left px-4 py-3 font-medium">Date</th>
                  <th className="text-left px-4 py-3 font-medium">Time</th>
                  <th className="text-left px-4 py-3 font-medium">Plan</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((att, i) => (
                  <tr
                    key={att.id}
                    className="border-t border-border hover:bg-muted/20 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium">{att.student_name || "—"}</p>
                        <p className="text-xs text-muted-foreground">{att.student_email || ""}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{att.date}</td>
                    <td className="px-4 py-3 text-muted-foreground">{att.time || "—"}</td>
                    <td className="px-4 py-3">{att.plan_name || "—"}</td>
                    <td className="px-4 py-3"><StatusBadge status={att.status || "present"} /></td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="gap-1 text-muted-foreground hover:text-primary rounded-lg"
                        onClick={() => sendEmailNotification(att)}
                        disabled={sendingEmail || !att.student_email}
                        title="Send attendance email"
                      >
                        <Mail className="w-4 h-4" />
                        <span className="hidden sm:inline">Notify</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}