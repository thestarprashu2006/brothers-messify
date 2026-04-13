import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CreditCard, Plus, Pencil, Trash2, Check, X, Save, Clock } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import GlassCard from "@/components/shared/GlassCard";
import EmptyState from "@/components/shared/EmptyState";
import { CardSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";

const ALL_MEALS = ["breakfast", "lunch", "dinner"];

function MealCheckboxes({ value = ALL_MEALS, onChange }) {
  const toggle = (meal) => {
    const next = value.includes(meal) ? value.filter(m => m !== meal) : [...value, meal];
    if (next.length > 0) onChange(next);
  };
  return (
    <div className="flex gap-2">
      {ALL_MEALS.map(m => (
        <button key={m} type="button" onClick={() => toggle(m)}
          className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all capitalize ${
            value.includes(m) ? "bg-primary text-white border-primary" : "bg-muted text-muted-foreground border-transparent"
          }`}>
          {m}
        </button>
      ))}
    </div>
  );
}

function PlanCard({ plan, onRefresh }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    plan_name: plan.plan_name,
    price: String(plan.price),
    duration_days: String(plan.duration_days),
    description: plan.description || "",
    is_active: plan.is_active !== false,
    allowed_meals: plan.allowed_meals || ALL_MEALS,
  });

  const saveMutation = useMutation({
    mutationFn: () => base44.entities.MembershipPlan.update(plan.id, {
      ...form,
      price: parseFloat(form.price),
      duration_days: parseInt(form.duration_days),
    }),
    onSuccess: () => { toast({ title: "Plan Updated!" }); setEditing(false); onRefresh(); },
  });

  const deleteMutation = useMutation({
    mutationFn: () => base44.entities.MembershipPlan.delete(plan.id),
    onSuccess: () => { toast({ title: "Plan Deleted" }); onRefresh(); },
  });

  const allowedMeals = plan.allowed_meals || ALL_MEALS;

  return (
    <motion.div layout className={`glass rounded-2xl overflow-hidden transition-all duration-300 ${editing ? "ring-2 ring-primary" : "hover:shadow-xl hover:-translate-y-1"}`}>
      <div className="h-1.5 bg-gradient-to-r from-primary to-accent" />
      <div className="p-5">
        {editing ? (
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Plan Name</Label>
              <Input value={form.plan_name} onChange={e => setForm({ ...form, plan_name: e.target.value })} className="rounded-xl font-semibold" placeholder="Plan name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Price (₹)</Label>
                <Input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="rounded-xl" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Duration (days)</Label>
                <Input type="number" value={form.duration_days} onChange={e => setForm({ ...form, duration_days: e.target.value })} className="rounded-xl" />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Description</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="rounded-xl text-sm" rows={2} placeholder="Plan description..." />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Included Meals</Label>
              <MealCheckboxes value={form.allowed_meals} onChange={v => setForm({ ...form, allowed_meals: v })} />
            </div>
            <div className="flex gap-2 pt-1">
              <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.plan_name || !form.price} className="flex-1 bg-gradient-to-r from-primary to-accent text-white rounded-xl h-9">
                <Check className="w-4 h-4 mr-1" />{saveMutation.isPending ? "Saving..." : "Save"}
              </Button>
              <Button variant="outline" onClick={() => setEditing(false)} className="rounded-xl h-9"><X className="w-4 h-4" /></Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-primary" />
              </div>
              <div className="flex gap-1">
                <button onClick={() => setEditing(true)} className="w-8 h-8 rounded-lg hover:bg-primary/10 flex items-center justify-center transition-colors">
                  <Pencil className="w-4 h-4 text-primary" />
                </button>
                <button onClick={() => { if (confirm(`Delete "${plan.plan_name}"?`)) deleteMutation.mutate(); }} className="w-8 h-8 rounded-lg hover:bg-destructive/10 flex items-center justify-center transition-colors">
                  <Trash2 className="w-4 h-4 text-destructive" />
                </button>
              </div>
            </div>

            <h3 className="font-heading font-bold text-lg leading-tight">{plan.plan_name}</h3>
            <p className="text-sm text-muted-foreground mb-2 line-clamp-2 mt-1">{plan.description || "No description"}</p>

            {/* Meal badges */}
            <div className="flex gap-1 mb-3">
              {ALL_MEALS.map(m => (
                <span key={m} className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                  allowedMeals.includes(m) ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground line-through opacity-50"
                }`}>{m}</span>
              ))}
            </div>

            <div className="flex items-baseline gap-1 mb-4">
              <span className="text-3xl font-heading font-bold text-gradient">₹{plan.price.toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {plan.duration_days} days</span>
              <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${plan.is_active !== false ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                {plan.is_active !== false ? "Active" : "Inactive"}
              </span>
            </div>

            <button onClick={() => setEditing(true)} className="w-full mt-4 py-2 rounded-xl border border-primary/20 text-primary text-sm font-medium hover:bg-primary/5 transition-colors flex items-center justify-center gap-2">
              <Pencil className="w-3.5 h-3.5" /> Edit this plan
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}

export default function AdminPlans() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showNewForm, setShowNewForm] = useState(false);
  const [newForm, setNewForm] = useState({ plan_name: "", price: "", duration_days: "", description: "", allowed_meals: ALL_MEALS });

  const { data: plans, isLoading } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => base44.entities.MembershipPlan.list(),
  });

  const createMutation = useMutation({
    mutationFn: () => base44.entities.MembershipPlan.create({
      ...newForm,
      price: parseFloat(newForm.price),
      duration_days: parseInt(newForm.duration_days),
      is_active: true,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      toast({ title: "Plan Created!" });
      setNewForm({ plan_name: "", price: "", duration_days: "", description: "", allowed_meals: ALL_MEALS });
      setShowNewForm(false);
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-plans"] });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Membership Plans"
        icon={CreditCard}
        subtitle="Set plan name, price, duration, and which meals are included"
        actions={
          <Button onClick={() => setShowNewForm(!showNewForm)} className="bg-gradient-to-r from-primary to-accent text-white rounded-xl">
            <Plus className="w-4 h-4 mr-2" /> New Plan
          </Button>
        }
      />

      {showNewForm && (
        <GlassCard animate={false} className="ring-2 ring-primary">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold">New Membership Plan</h3>
            <button onClick={() => setShowNewForm(false)} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm mb-1.5 block">Plan Name *</Label>
              <Input value={newForm.plan_name} onChange={e => setNewForm({ ...newForm, plan_name: e.target.value })} className="rounded-xl" placeholder="e.g. Monthly Basic" />
            </div>
            <div>
              <Label className="text-sm mb-1.5 block">Price (₹) *</Label>
              <Input type="number" value={newForm.price} onChange={e => setNewForm({ ...newForm, price: e.target.value })} className="rounded-xl" placeholder="e.g. 2000" />
            </div>
            <div>
              <Label className="text-sm mb-1.5 block">Duration (days) *</Label>
              <Input type="number" value={newForm.duration_days} onChange={e => setNewForm({ ...newForm, duration_days: e.target.value })} className="rounded-xl" placeholder="e.g. 30" />
            </div>
            <div>
              <Label className="text-sm mb-1.5 block">Description</Label>
              <Input value={newForm.description} onChange={e => setNewForm({ ...newForm, description: e.target.value })} className="rounded-xl" placeholder="Short description" />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-sm mb-1.5 block">Included Meals</Label>
              <MealCheckboxes value={newForm.allowed_meals} onChange={v => setNewForm({ ...newForm, allowed_meals: v })} />
            </div>
          </div>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending || !newForm.plan_name || !newForm.price || !newForm.duration_days}
            className="mt-4 bg-gradient-to-r from-primary to-accent text-white rounded-xl"
          >
            <Save className="w-4 h-4 mr-2" />
            {createMutation.isPending ? "Creating..." : "Create Plan"}
          </Button>
        </GlassCard>
      )}

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </div>
      ) : !plans?.length ? (
        <EmptyState icon={CreditCard} title="No Plans Yet" description='Click "New Plan" to create your first membership plan.' />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((plan, i) => (
            <motion.div key={plan.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <PlanCard plan={plan} onRefresh={refresh} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}