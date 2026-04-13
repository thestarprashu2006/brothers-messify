import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval, getDay, getHours, differenceInDays } from "date-fns";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import {
  BarChart2, Users, TrendingUp, Clock, Star, Search, ChevronDown, Award, Flame, Calendar
} from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import GlassCard from "@/components/shared/GlassCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";

// ─── Attendance Heatmap for one student ───────────────────────────────────────
function MonthHeatmap({ records, month }) {
  const start = startOfMonth(month);
  const end = endOfMonth(month);
  const days = eachDayOfInterval({ start, end });
  const presentSet = new Set(records.map(r => r.date));

  // pad start so week starts on Sunday
  const startPad = getDay(start);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
          <div key={d} className="text-center text-[9px] text-muted-foreground font-semibold">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array(startPad).fill(null).map((_, i) => <div key={`pad-${i}`} />)}
        {days.map(day => {
          const ds = format(day, "yyyy-MM-dd");
          const present = presentSet.has(ds);
          return (
            <div
              key={ds}
              title={`${format(day, "MMM d")} — ${present ? "Present" : "Absent"}`}
              className={`aspect-square rounded-sm flex items-center justify-center text-[9px] font-medium transition-all
                ${present
                  ? "bg-primary text-white shadow-sm"
                  : "bg-muted text-muted-foreground/50"}`}
            >
              {format(day, "d")}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Student Analytics Card ────────────────────────────────────────────────────
function StudentAnalyticsCard({ student, allAttendance }) {
  const [expanded, setExpanded] = useState(false);
  const records = allAttendance.filter(a => a.student_profile_id === String(student.id));

  const now = new Date();
  const last30 = records.filter(r => {
    const d = new Date(r.date);
    return differenceInDays(now, d) <= 30;
  });

  // Consistency score: attendance days in last 30 / 30 * 100
  const consistency = Math.round((last30.length / 30) * 100);

  // Peak hour analysis
  const hourCounts = {};
  records.forEach(r => {
    if (r.time) {
      const hour = parseInt(r.time.split(":")[0]);
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    }
  });
  const peakHour = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0];

  const scoreColor = consistency >= 80 ? "text-emerald-600" : consistency >= 50 ? "text-amber-500" : "text-red-500";
  const scoreBg = consistency >= 80 ? "bg-emerald-50 border-emerald-200" : consistency >= 50 ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-200";

  // Last 3 months for heatmaps
  const months = [now, new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth() - 2, 1)];

  // Trend chart: last 8 weeks attendance count
  const weeklyTrend = Array.from({ length: 8 }, (_, i) => {
    const weekEnd = subDays(now, i * 7);
    const weekStart = subDays(weekEnd, 6);
    const count = records.filter(r => {
      const d = new Date(r.date);
      return d >= weekStart && d <= weekEnd;
    }).length;
    return { week: `W-${i === 0 ? "Now" : i}`, count };
  }).reverse();

  return (
    <div className="border border-border/50 rounded-2xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 p-4 hover:bg-muted/30 transition-colors text-left"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 overflow-hidden">
          {student.photo_url
            ? <img src={student.photo_url} alt="" className="w-full h-full object-cover" />
            : <span className="text-sm font-bold text-white">{student.full_name?.[0]?.toUpperCase()}</span>
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">{student.full_name}</p>
          <p className="text-xs text-muted-foreground">{student.roll_number || student.user_email} • {records.length} total visits</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold ${scoreBg} ${scoreColor}`}>
          <Flame className="w-3.5 h-3.5" />
          {consistency}%
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="border-t border-border/50 p-4 space-y-5 bg-muted/10"
        >
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-background rounded-xl p-3 text-center border border-border/40">
              <p className="text-2xl font-bold text-primary">{records.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Total Visits</p>
            </div>
            <div className="bg-background rounded-xl p-3 text-center border border-border/40">
              <p className={`text-2xl font-bold ${scoreColor}`}>{consistency}%</p>
              <p className="text-xs text-muted-foreground mt-0.5">Consistency</p>
            </div>
            <div className="bg-background rounded-xl p-3 text-center border border-border/40">
              <p className="text-2xl font-bold text-accent">{peakHour ? `${peakHour[0]}h` : "—"}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Peak Hour</p>
            </div>
          </div>

          {/* Weekly trend */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Weekly Trend</p>
            <ResponsiveContainer width="100%" height={80}>
              <LineChart data={weeklyTrend} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fontSize: 9, fill: "hsl(260 10% 45%)" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Line type="monotone" dataKey="count" stroke="hsl(263, 70%, 50%)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Monthly Heatmaps */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Monthly Heatmap</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {months.map((m, i) => (
                <div key={i}>
                  <p className="text-xs font-semibold text-center mb-2">{format(m, "MMMM yyyy")}</p>
                  <MonthHeatmap records={records} month={m} />
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ─── Main Analytics Page ───────────────────────────────────────────────────────
export default function AdminAnalytics() {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("consistency");

  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ["admin-students"],
    queryFn: () => base44.entities.StudentProfile.list("-created_date", 200),
  });

  const { data: allAttendance, isLoading: attLoading } = useQuery({
    queryKey: ["admin-all-attendance"],
    queryFn: () => base44.entities.Attendance.list("-date", 2000),
  });

  const isLoading = studentsLoading || attLoading;

  // Overall daily attendance for past 30 days
  const dailyData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const d = subDays(new Date(), 29 - i);
      const ds = format(d, "yyyy-MM-dd");
      return {
        day: format(d, "MMM d"),
        count: (allAttendance || []).filter(a => a.date === ds).length,
      };
    });
  }, [allAttendance]);

  // Peak hour chart
  const hourData = useMemo(() => {
    const counts = {};
    (allAttendance || []).forEach(r => {
      if (r.time) {
        const h = parseInt(r.time.split(":")[0]);
        if (!isNaN(h)) counts[h] = (counts[h] || 0) + 1;
      }
    });
    return Array.from({ length: 24 }, (_, h) => ({
      hour: h === 0 ? "12am" : h < 12 ? `${h}am` : h === 12 ? "12pm" : `${h - 12}pm`,
      count: counts[h] || 0,
    })).filter((_, h) => h >= 5 && h <= 22);
  }, [allAttendance]);

  // Compute and sort students
  const rankedStudents = useMemo(() => {
    const now = new Date();
    return (students || [])
      .filter(s => {
        const q = search.toLowerCase();
        return !q || s.full_name?.toLowerCase().includes(q) || s.roll_number?.toLowerCase().includes(q);
      })
      .map(s => {
        const records = (allAttendance || []).filter(a => a.student_profile_id === String(s.id));
        const last30 = records.filter(r => differenceInDays(now, new Date(r.date)) <= 30);
        const consistency = Math.round((last30.length / 30) * 100);
        return { ...s, totalVisits: records.length, consistency };
      })
      .sort((a, b) => sortBy === "consistency" ? b.consistency - a.consistency : b.totalVisits - a.totalVisits);
  }, [students, allAttendance, search, sortBy]);

  const totalToday = (allAttendance || []).filter(a => a.date === format(new Date(), "yyyy-MM-dd")).length;
  const avgConsistency = rankedStudents.length
    ? Math.round(rankedStudents.reduce((s, r) => s + r.consistency, 0) / rankedStudents.length)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" icon={BarChart2} subtitle="Attendance patterns & student insights" />

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Today's Attendance", value: totalToday, icon: Calendar, color: "text-primary" },
          { label: "Total Students", value: students?.length || 0, icon: Users, color: "text-accent" },
          { label: "Avg Consistency", value: `${avgConsistency}%`, icon: Star, color: "text-amber-500" },
          { label: "Total Records", value: allAttendance?.length || 0, icon: TrendingUp, color: "text-emerald-500" },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <GlassCard animate={false} className="!p-4">
              <s.icon className={`w-5 h-5 ${s.color} mb-2`} />
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-bold font-heading">{s.value}</p>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* 30-day attendance chart */}
      <GlassCard animate={false}>
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 className="w-5 h-5 text-primary" />
          <h3 className="font-heading font-bold text-sm sm:text-base">30-Day Attendance Trend</h3>
        </div>
        {attLoading ? (
          <div className="h-40 flex items-center justify-center"><div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" /></div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={dailyData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" />
              <XAxis dataKey="day" tick={{ fontSize: 9, fill: "hsl(260 10% 45%)" }} axisLine={false} tickLine={false} interval={4} />
              <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "hsl(260 10% 45%)" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "rgba(255,255,255,0.95)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 10, fontSize: 12 }} formatter={v => [v, "Students"]} />
              <Bar dataKey="count" fill="url(#grad1)" radius={[5, 5, 0, 0]} maxBarSize={28} />
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(263,70%,50%)" />
                  <stop offset="100%" stopColor="hsl(280,60%,65%)" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        )}
      </GlassCard>

      {/* Peak hours chart */}
      <GlassCard animate={false}>
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-accent" />
          <h3 className="font-heading font-bold text-sm sm:text-base">Peak Hours</h3>
        </div>
        {attLoading ? (
          <div className="h-32 flex items-center justify-center"><div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" /></div>
        ) : (
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={hourData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.07)" />
              <XAxis dataKey="hour" tick={{ fontSize: 9, fill: "hsl(260 10% 45%)" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "rgba(255,255,255,0.95)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 10, fontSize: 12 }} formatter={v => [v, "Check-ins"]} />
              <Bar dataKey="count" fill="url(#grad2)" radius={[4, 4, 0, 0]} maxBarSize={22} />
              <defs>
                <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(280,60%,55%)" />
                  <stop offset="100%" stopColor="hsl(300,50%,70%)" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        )}
      </GlassCard>

      {/* Per-student analytics */}
      <GlassCard animate={false} className="!p-0 overflow-hidden">
        <div className="p-4 border-b border-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 flex-1">
              <Award className="w-5 h-5 text-primary" />
              <h3 className="font-heading font-bold text-sm sm:text-base">Per-Student Analytics</h3>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 sm:w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input placeholder="Search student..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 rounded-xl text-xs" />
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-8 w-36 rounded-xl text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="consistency">By Consistency</SelectItem>
                  <SelectItem value="visits">By Total Visits</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="p-4"><TableSkeleton rows={5} /></div>
        ) : (
          <div className="divide-y divide-border/30 p-2 space-y-1">
            {rankedStudents.map(student => (
              <StudentAnalyticsCard
                key={student.id}
                student={student}
                allAttendance={allAttendance || []}
              />
            ))}
            {rankedStudents.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-10">No students found.</p>
            )}
          </div>
        )}
      </GlassCard>
    </div>
  );
}