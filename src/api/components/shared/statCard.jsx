import React from "react";
import { motion } from "framer-motion";

export default function StatCard({ title, value, icon: Icon, color = "primary", delay = 0 }) {
  const colorMap = {
    primary: "from-primary/20 to-primary/5 text-primary",
    accent: "from-accent/20 to-accent/5 text-accent",
    green: "from-emerald-500/20 to-emerald-500/5 text-emerald-600",
    amber: "from-amber-500/20 to-amber-500/5 text-amber-600",
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay }}
      className="glass rounded-2xl p-5 relative overflow-hidden group hover:shadow-lg transition-all duration-300"
    >
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full bg-gradient-to-br ${colorMap[color]} opacity-40 -translate-y-6 translate-x-6 group-hover:scale-125 transition-transform duration-500`} />
      <div className="relative">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorMap[color]} flex items-center justify-center mb-3`}>
          <Icon className="w-5 h-5" />
        </div>
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <p className="text-2xl font-heading font-bold mt-1">{value}</p>
      </div>
    </motion.div>
  );
}