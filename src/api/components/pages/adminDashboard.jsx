import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, isPast, differenceInDays } from "date-fns";
import {
  Users, CreditCard, CalendarCheck, AlertCircle,
  LayoutDashboard, Pencil, Check, X, CheckCircle2, Trash2, TrendingUp, Clock
} from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import GlassCard from "@/components/shared/GlassCard";
import { StatSkeleton, TableSkeleton } from "@/components/shared/LoadingSkeleton";
import QRScanner from "@/components/admin/QRScanner";
import AttendanceChart from "@/components/admin/AttendanceChart";
import StudentDetailModal from "@/components/admin/StudentDetailModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";

async function sendPaymentNotification(student) {
  await base44.entities.Notification.create({
    student_email: student.user_email,
    title: "Payment Accepted ✓",
    message: `Your payment for the ${student.selected_plan_name || "mess"} plan has been accepted by the admin. Your membership is now active!`,
    type: "payment_reminder",
    is_read: false,
  });
}

// Mobile student card (for small screens)
function StudentCard({ student, plans, onRefresh, onOpenDetail }) {
  const { toast } = useToast();
  const isExpired = student.plan_expiry ? isPast(new Date(student.plan_expiry + "T23:59:59")) : true;
  const daysLeft = student.plan_expiry ? differenceInDays(new Date(student.plan_expiry), new Date()) : 0;
  const hasPlan = !!student.selected_plan_id;

  const togglePaid = useMutation({
    mutationFn: async () => {
      if (!hasPlan) return;
      const newStatus = student.payment_status === "paid" ? "unpaid" : "paid";
      await base44.entities.StudentProfile.update(student.id, { payment_status: newStatus, is_active: newStatus === "paid" });
      if (newStatus === "paid") await sendPaymentNotification(student);
    },
    onSuccess: () => { toast({ title: "Payment status updated" }); onRefresh(); },
  });

  const deleteMutation = useMutation({
    mutationFn: () => base44.entities.StudentProfile.delete(student.id),
    onSuccess: () => { toast({ title: "Student removed" }); onRefresh(); },
  });

  return (
    <div className="p-4 border-b border-border/40 last:border-0">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 overflow-hidden">
          {student.photo_url
            ? <img src={student.photo_url} alt="" className="w-full h-full object-cover" />
            : <span className="text-sm font-bold text-white">{student.full_name?.[0]?.toUpperCase()}</span>
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate cursor-pointer hover:text-primary" onClick={onOpenDetail}>{student.full_name}</p>
          <p className="text-xs text-muted-foreground">{student.roll_number || "No Roll"} • {student.phone || "No Phone"}</p>
          <div className="flex flex-wrap gap-1.5 mt-2 items-center">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded-full">{student.selected_plan_name || "No Plan"}</span>
            <button
              onClick={() => { if (!hasPlan) { toast({ title: "Select a plan first", description: "Assign a plan before marking payment.", variant: "destructive" }); return; } togglePaid.mutate(); }}
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border transition-all ${
                !hasPlan ? "bg-muted text-muted-foreground border-muted-foreground/30 cursor-not-allowed opacity-60"
                : student.payment_status === "paid" ? "bg-emerald-100 text-emerald-700 border-emerald-300"
                : "bg-red-100 text-red-700 border-red-300"}`}
              title={!hasPlan ? "Assign a plan first" : ""}
            >
              {!hasPlan ? "No Plan" : student.payment_status === "paid" ? "✓ Paid" : "✗ Unpaid"}
            </button>
            {student.plan_expiry && (
              <span className={`text-xs px-2 py-0.5 rounded-full ${isExpired ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"}`}>
                {isExpired ? "Expired" : `${daysLeft}d left`}
              </span>
            )}
          </div>
        </div>
        <button onClick={() => { if (confirm("Remove student?")) deleteMutation.mutate(); }} className="p-1.5 rounded-lg hover:bg-red-100">
          <Trash2 className="w-4 h-4 text-destructive" />
        </button>
      </div>
    </div>
  );
}

// Desktop inline editable row
function InlineStudentRow({ student, plans, onRefresh, onOpenDetail }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    full_name: student.full_name,
    phone: student.phone || "",
    roll_number: student.roll_number || "",
    payment_status: student.payment_status || "unpaid",
    selected_plan_id: student.selected_plan_id || "",
    plan_expiry: student.plan_expiry || "",
  });

  const isExpired = student.plan_expiry ? isPast(new Date(student.plan_expiry + "T23:59:59")) : true;
  const daysLeft = student.plan_expiry ? differenceInDays(new Date(student.plan_expiry), new Date()) : 0;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const plan = plans.find(p => String(p.id) === form.selected_plan_id);
      const wasUnpaid = student.payment_status !== "paid";
      const nowPaid = form.payment_status === "paid";
      await base44.entities.StudentProfile.update(student.id, {
        ...form,
        selected_plan_name: plan?.plan_name || student.selected_plan_name,
        is_active: form.payment_status === "paid" && !!form.plan_expiry && !isPast(new Date(form.plan_expiry + "T23:59:59")),
      });
      if (wasUnpaid && nowPaid) {
        await sendPaymentNotification({ ...student, selected_plan_name: plan?.plan_name || student.selected_plan_name });
      }
    },
    onSuccess: () => { toast({ title: "Saved" }); setEditing(false); onRefresh(); },
  });

  const hasPlan = !!student.selected_plan_id;

  const togglePaid = useMutation({
    mutationFn: async () => {
      if (!hasPlan) return;
      const newStatus = student.payment_status === "paid" ? "unpaid" : "paid";
      await base44.entities.StudentProfile.update(student.id, { payment_status: newStatus, is_active: newStatus === "paid" });
      if (newStatus === "paid") await sendPaymentNotification(student);
    },
    onSuccess: () => { toast({ title: "Payment status updated" }); onRefresh(); },
  });

  const deleteMutation = useMutation({
    mutationFn: () => base44.entities.StudentProfile.delete(student.id),
    onSuccess: () => { toast({ title: "Student removed" }); onRefresh(); },
  });

  if (editing) {
    return (
      <tr className="bg-primary/5 border-b border-border">
        <td className="px-3 py-2"><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="rounded-lg h-8 text-sm" /></td>
        <td className="px-3 py-2"><Input value={form.roll_number} onChange={e => setForm({ ...form, roll_number: e.target.value })} className="rounded-lg h-8 text-sm" placeholder="Roll No" /></td>
        <td className="px-3 py-2"><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="rounded-lg h-8 text-sm" placeholder="Phone" /></td>
        <td className="px-3 py-2">
          <Select value={form.selected_plan_id} onValueChange={v => setForm({ ...form, selected_plan_id: v })}>
            <SelectTrigger className="h-8 rounded-lg text-sm"><SelectValue placeholder="Plan" /></SelectTrigger>
            <SelectContent>{plans.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.plan_name}</SelectItem>)}</SelectContent>
          </Select>
        </td>
        <td className="px-3 py-2">
          <Select value={form.payment_status} onValueChange={v => setForm({ ...form, payment_status: v })}>
            <SelectTrigger className="h-8 rounded-lg text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
            </SelectContent>
          </Select>
        </td>
        <td className="px-3 py-2"><Input type="date" value={form.plan_expiry} onChange={e => setForm({ ...form, plan_expiry: e.target.value })} className="rounded-lg h-8 text-sm" /></td>
        <td className="px-3 py-2">
          <div className="flex gap-1">
            <button onClick={() => saveMutation.mutate()} className="w-7 h-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600"><Check className="w-3.5 h-3.5" /></button>
            <button onClick={() => setEditing(false)} className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80"><X className="w-3.5 h-3.5" /></button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-b border-border/50 hover:bg-muted/30 transition-colors group">
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2 cursor-pointer" onClick={onOpenDetail}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 overflow-hidden">
            {student.photo_url ? <img src={student.photo_url} alt="" className="w-full h-full object-cover" /> : <span className="text-xs font-bold text-white">{student.full_name?.[0]?.toUpperCase()}</span>}
          </div>
          <span className="text-sm font-medium hover:text-primary hover:underline">{student.full_name}</span>
        </div>
      </td>
      <td className="px-3 py-2.5 text-sm text-muted-foreground">{student.roll_number || "—"}</td>
      <td className="px-3 py-2.5 text-sm text-muted-foreground">{student.phone || "—"}</td>
      <td className="px-3 py-2.5 text-sm">{student.selected_plan_name || "—"}</td>
      <td className="px-3 py-2.5">
        <button
        onClick={() => { if (!hasPlan) { toast({ title: "Select a plan first", description: "Edit the row and assign a plan before marking as paid.", variant: "destructive" }); return; } togglePaid.mutate(); }}
        title={!hasPlan ? "Assign a plan first" : ""}
        className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition-all ${
          !hasPlan ? "bg-muted text-muted-foreground border-muted-foreground/30 cursor-not-allowed opacity-60"
          : student.payment_status === "paid" ? "bg-emerald-100 text-emerald-700 border-emerald-300 hover:bg-emerald-200"
          : "bg-red-100 text-red-700 border-red-300 hover:bg-red-200"}`}>
        {!hasPlan ? "No Plan" : student.payment_status === "paid" ? "✓ Paid" : "✗ Unpaid"}
      </button>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">{student.plan_expiry || "—"}</span>
          {student.plan_expiry && !isExpired && <span className="text-xs text-emerald-600 font-medium">{daysLeft}d left</span>}
          {student.plan_expiry && isExpired && <span className="text-xs text-red-500 font-medium">Expired</span>}
        </div>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => setEditing(true)} className="w-7 h-7 rounded-lg hover:bg-primary/10 flex items-center justify-center"><Pencil className="w-3.5 h-3.5 text-primary" /></button>
          <button onClick={() => { if (confirm("Remove student?")) deleteMutation.mutate(); }} className="w-7 h-7 rounded-lg hover:bg-red-100 flex items-center justify-center"><Trash2 className="w-3.5 h-3.5 text-destructive" /></button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const [selectedStudent, setSelectedStudent] = useState(null);

  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ["admin-students"],
    queryFn: () => base44.entities.StudentProfile.list("-created_date", 200),
  });

  // Auto-expire: mark paid students with expired plans as unpaid
  useEffect(() => {
    if (!students) return;
    const expired = students.filter(s =>
      s.payment_status === "paid" &&
      s.plan_expiry &&
      isPast(new Date(s.plan_expiry + "T23:59:59"))
    );
    expired.forEach(s => {
      base44.entities.StudentProfile.update(s.id, { payment_status: "unpaid", is_active: false });
    });
    if (expired.length > 0) {
      setTimeout(() => queryClient.invalidateQueries({ queryKey: ["admin-students"] }), 1000);
    }
  }, [students]);

  const { data: todayAttendance, isLoading: attendanceLoading, refetch: refetchAttendance } = useQuery({
    queryKey: ["admin-today-attendance"],
    queryFn: () => base44.entities.Attendance.filter({ date: format(new Date(), "yyyy-MM-dd") }),
  });

  const { data: plans } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => base44.entities.MembershipPlan.list(),
  });

  const isLoading = studentsLoading || attendanceLoading;

  const totalStudents   = students?.length || 0;
  const activeStudents  = students?.filter(s => s.payment_status === "paid" && s.is_active).length || 0;
  const todayCount      = todayAttendance?.length || 0;
  const unpaidStudents  = students?.filter(s => s.payment_status !== "paid").length || 0;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-students"] });
    queryClient.invalidateQueries({ queryKey: ["admin-today-attendance"] });
    queryClient.invalidateQueries({ queryKey: ["admin-all-attendance-chart"] });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        icon={LayoutDashboard}
        subtitle={format(new Date(), "EEEE, MMM dd yyyy")}
      />

      {/* Stats Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <StatSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard title="Total Students"     value={totalStudents}  icon={Users}         color="primary" delay={0}   />
          <StatCard title="Active Members"     value={activeStudents} icon={CreditCard}    color="green"   delay={0.1} />
          <StatCard title="Today's Attendance" value={todayCount}     icon={CalendarCheck} color="accent"  delay={0.2} />
          <StatCard title="Unpaid"             value={unpaidStudents} icon={AlertCircle}   color="amber"   delay={0.3} />
        </div>
      )}

      <AttendanceChart />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <QRScanner onAttendanceMarked={refresh} />

        <GlassCard animate={false}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-sm sm:text-base">Today's Check-ins ({todayCount})</h3>
            <Clock className="w-5 h-5 text-muted-foreground" />
          </div>
          {attendanceLoading ? (
            <TableSkeleton rows={4} />
          ) : !todayAttendance?.length ? (
            <p className="text-sm text-muted-foreground text-center py-8">No attendance marked yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {(todayAttendance || []).map((att) => (
                <div key={att.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{att.student_name}</p>
                    <p className="text-xs text-muted-foreground">{att.plan_name} • {att.time}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Students Table */}
      <GlassCard animate={false} className="overflow-hidden !p-0">
        <div className="p-4 sm:p-5 border-b border-border/50 flex items-center justify-between">
          <div>
            <h3 className="font-heading font-bold text-sm sm:text-base">All Students</h3>
            <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block">Click edit icon or payment badge to make changes</p>
          </div>
          <TrendingUp className="w-5 h-5 text-muted-foreground" />
        </div>

        {studentsLoading ? (
          <div className="p-5"><TableSkeleton rows={6} /></div>
        ) : students?.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10">No students registered yet.</p>
        ) : (
          <>
            {/* Mobile card list */}
            <div className="sm:hidden divide-y divide-border/40">
              {(students || []).map(student => (
                <StudentCard key={student.id} student={student} plans={plans || []} onRefresh={refresh} onOpenDetail={() => setSelectedStudent(student)} />
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-muted/40 text-xs text-muted-foreground font-semibold uppercase tracking-wide">
                    <th className="px-3 py-3 text-left">Student</th>
                    <th className="px-3 py-3 text-left">Roll No</th>
                    <th className="px-3 py-3 text-left">Phone</th>
                    <th className="px-3 py-3 text-left">Plan</th>
                    <th className="px-3 py-3 text-left">Payment</th>
                    <th className="px-3 py-3 text-left">Expiry</th>
                    <th className="px-3 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(students || []).map(student => (
                    <InlineStudentRow key={student.id} student={student} plans={plans || []} onRefresh={refresh} onOpenDetail={() => setSelectedStudent(student)} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </GlassCard>

      {selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          plans={plans || []}
          onClose={() => setSelectedStudent(null)}
          onUpdate={() => { refresh(); setSelectedStudent(null); }}
        />
      )}
    </div>
  );
}