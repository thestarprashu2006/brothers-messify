import React from "react";
import { Badge } from "@/components/ui/badge";

export default function StatusBadge({ status, className = "" }) {
  const styles = {
    paid: "bg-emerald-100 text-emerald-700 border-emerald-200",
    unpaid: "bg-red-100 text-red-700 border-red-200",
    unpaid_qr_visible: "bg-purple-100 text-purple-700 border-purple-200",
    active: "bg-emerald-100 text-emerald-700 border-emerald-200",
    expired: "bg-amber-100 text-amber-700 border-amber-200",
    present: "bg-emerald-100 text-emerald-700 border-emerald-200",
    verified: "bg-blue-100 text-blue-700 border-blue-200",
  };

  const labels = {
    unpaid_qr_visible: "QR Enabled",
  };

  return (
    <Badge variant="outline" className={`${styles[status] || "bg-muted text-muted-foreground"} capitalize font-medium text-xs ${className}`}>
      {labels[status] || status}
    </Badge>
  );
}