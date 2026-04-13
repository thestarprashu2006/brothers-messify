import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CreditCard, Check, Sparkles, Star, Crown, Zap, Lock } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import { CardSkeleton } from "@/components/shared/LoadingSkeleton";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { isPast } from "date-fns";

const planIcons = [Sparkles, Star, Crown, Zap, CreditCard, Star];

export default function MembershipPlans() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: plans, isLoading: plansLoading } = useQuery({
    queryKey: ["plans"],
    queryFn: () => base44.entities.MembershipPlan.filter({ is_active: true }),
  });

  const { data: profiles } = useQuery({
    queryKey: ["my-profile", user?.email],
    queryFn: () => base44.entities.StudentProfile.filter({ user_email: user.email }),
    enabled: !!user?.email,
  });

  const profile = profiles?.[0];

  // Check if user has an active paid plan
  const hasActivePlan = profile?.payment_status === "paid" &&
    profile?.selected_plan_id &&
    (!profile?.plan_expiry || !isPast(new Date(profile.plan_expiry + "T23:59:59")));

  const selectPlanMutation = useMutation({
    mutationFn: async (plan) => {
      if (profile) {
        await base44.entities.StudentProfile.update(profile.id, {
          selected_plan_id: String(plan.id),
          selected_plan_name: plan.plan_name,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast({ title: "Plan Selected!", description: "Your plan has been updated. Wait for admin to activate payment." });
    },
  });

  if (plansLoading) {
    return (
      <div className="space-y-6 pb-20 md:pb-6">
        <PageHeader title="Membership Plans" icon={CreditCard} subtitle="Choose your mess plan" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <PageHeader title="Membership Plans" icon={CreditCard} subtitle="Choose the perfect plan for your mess needs" />

      {/* Active plan info banner */}
      {hasActivePlan && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Check className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="font-semibold text-emerald-800 text-sm">Active Plan: {profile.selected_plan_name}</p>
            <p className="text-xs text-emerald-600">
              Your plan is active until {profile.plan_expiry || "—"}. You cannot change plans until it expires.
            </p>
          </div>
        </motion.div>
      )}

      {!plans?.length ? (
        <EmptyState icon={CreditCard} title="No Plans Available" description="Plans will be added by the admin soon." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan, index) => {
            const Icon = planIcons[index % planIcons.length];
            const isSelected = profile?.selected_plan_id === String(plan.id);
            const isPopular = index === 1;
            const isLocked = hasActivePlan && !isSelected;

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className={`relative group glass rounded-2xl p-6 transition-all duration-300
                  ${isSelected ? "ring-2 ring-primary glow-purple" : ""}
                  ${isLocked ? "opacity-60" : "hover:shadow-xl hover:-translate-y-1"}`}
              >
                {isPopular && !isLocked && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-primary to-accent text-white text-xs font-bold px-4 py-1 rounded-full">
                    Popular
                  </div>
                )}

                {isLocked && (
                  <div className="absolute top-4 right-4">
                    <Lock className="w-5 h-5 text-muted-foreground" />
                  </div>
                )}

                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4
                  ${isPopular ? "bg-gradient-to-br from-primary to-accent" : "bg-primary/10"}`}>
                  <Icon className={`w-6 h-6 ${isPopular ? "text-white" : "text-primary"}`} />
                </div>

                <h3 className="font-heading font-bold text-xl mb-1">{plan.plan_name}</h3>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{plan.description || "Standard mess plan"}</p>

                <div className="mb-6">
                  <span className="text-3xl font-heading font-bold text-gradient">₹{plan.price}</span>
                  <span className="text-muted-foreground text-sm ml-1">/ {plan.duration_days} days</span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>{plan.duration_days} days access</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>QR attendance</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>Digital membership</span>
                  </div>
                </div>

                {/* Included meals */}
                <div className="mb-6">
                  <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wide">Included Meals</p>
                  <div className="flex gap-2">
                    {["breakfast", "lunch", "dinner"].map(m => {
                      const included = (plan.allowed_meals || ["breakfast", "lunch", "dinner"]).includes(m);
                      const labels = { breakfast: "🌅 Breakfast", lunch: "☀️ Lunch", dinner: "🌙 Dinner" };
                      return (
                        <span key={m} className={`flex-1 text-center text-xs py-1.5 rounded-lg font-medium ${
                          included ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground line-through opacity-50"
                        }`}>{labels[m]}</span>
                      );
                    })}
                  </div>
                </div>

                <Button
                  className={`w-full rounded-xl font-semibold ${
                    isSelected
                      ? "bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20"
                      : isLocked
                      ? "bg-muted text-muted-foreground cursor-not-allowed"
                      : "bg-gradient-to-r from-primary to-accent text-white hover:opacity-90"
                  }`}
                  onClick={() => !isLocked && !isSelected && selectPlanMutation.mutate(plan)}
                  disabled={isSelected || isLocked || selectPlanMutation.isPending}
                >
                  {isSelected ? "✓ Current Plan" : isLocked ? "Locked" : "Select Plan"}
                </Button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}