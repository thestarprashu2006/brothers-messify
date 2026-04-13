import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Search, Filter, X, ChevronDown } from "lucide-react";
import { format, addDays, isPast } from "date-fns";
import PageHeader from "@/components/shared/PageHeader";
import GlassCard from "@/components/shared/GlassCard";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StudentDetailModal from "@/components/admin/StudentDetailModal";

export default function AdminStudents() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedStudent, setSelectedStudent] = useState(null);

  const { data: students, isLoading } = useQuery({
    queryKey: ["admin-students"],
    queryFn: () => base44.entities.StudentProfile.list("-created_date", 200),
  });

  const { data: plans } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => base44.entities.MembershipPlan.list(),
  });

  const filtered = (students || []).filter(s => {
    const q = search.toLowerCase();
    const matchesSearch = !q || 
      s.full_name?.toLowerCase().includes(q) ||
      s.roll_number?.toLowerCase().includes(q) ||
      s.phone?.includes(q) ||
      s.user_email?.toLowerCase().includes(q) ||
      s.selected_plan_name?.toLowerCase().includes(q);
    
    const matchesPayment = paymentFilter === "all" || s.payment_status === paymentFilter;
    
    const isExpired = s.plan_expiry ? isPast(new Date(s.plan_expiry)) : true;
    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" && s.payment_status === "paid" && !isExpired) ||
      (statusFilter === "expired" && isExpired);

    return matchesSearch && matchesPayment && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Student Management" icon={Users} subtitle={`${students?.length || 0} students registered`} />

      {/* Filters */}
      <GlassCard animate={false} className="!p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, ID, phone, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 rounded-xl"
            />
          </div>
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="w-full sm:w-36 rounded-xl">
              <SelectValue placeholder="Payment" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-36 rounded-xl">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </GlassCard>

      {/* Students List */}
      {isLoading ? (
        <GlassCard animate={false}><TableSkeleton rows={8} /></GlassCard>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="No Students Found" description="Try adjusting your search or filters." />
      ) : (
        <div className="space-y-2">
          {filtered.map((student, i) => {
            const isExpired = student.plan_expiry ? isPast(new Date(student.plan_expiry)) : true;
            return (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => setSelectedStudent(student)}
                className="glass rounded-xl p-4 flex items-center gap-4 cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {student.photo_url ? (
                    <img src={student.photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg font-bold text-white">{student.full_name?.[0]?.toUpperCase()}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{student.full_name}</p>
                  <p className="text-xs text-muted-foreground">{student.roll_number || student.user_email}</p>
                  <p className="text-xs text-muted-foreground">{student.selected_plan_name || "No plan"}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={student.payment_status || "unpaid"} />
                  {student.payment_status === "paid" && (
                    <StatusBadge status={isExpired ? "expired" : "active"} />
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedStudent && (
          <StudentDetailModal
            student={selectedStudent}
            plans={plans || []}
            onClose={() => setSelectedStudent(null)}
            onUpdate={() => {
              queryClient.invalidateQueries({ queryKey: ["admin-students"] });
              setSelectedStudent(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}