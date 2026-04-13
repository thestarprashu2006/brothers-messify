import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import GlassCard from "@/components/shared/GlassCard";

// Minimal QR code generator using the qrcodejs approach via script injection
function useQRCode(canvasRef, data) {
  useEffect(() => {
    if (!canvasRef.current || !data) return;
    const canvas = canvasRef.current;
    const size = 220;
    canvas.width = size;
    canvas.height = size;

    // Use the QRious library loaded from CDN via script tag
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js";
    script.onload = () => {
      if (window.QRious) {
        new window.QRious({
          element: canvas,
          value: data,
          size: size,
          backgroundAlpha: 1,
          foreground: "#3b0764",
          background: "#ffffff",
          level: "H",
        });
      }
    };
    if (!window.QRious) {
      document.head.appendChild(script);
    } else {
      new window.QRious({
        element: canvas,
        value: data,
        size: size,
        foreground: "#3b0764",
        background: "#ffffff",
        level: "H",
      });
    }
  }, [data]);
}

export default function QRDisplay({ profile }) {
  const canvasRef = useRef(null);

  const qrData = JSON.stringify({
    sid: profile.id,
    roll: profile.roll_number || "",
    name: profile.full_name,
  });

  useQRCode(canvasRef, qrData);

  return (
    <GlassCard delay={0.4} className="text-center">
      <div className="flex items-center justify-center gap-2 mb-4">
        <Shield className="w-5 h-5 text-primary" />
        <h3 className="font-heading font-semibold">Your QR Code</h3>
      </div>

      <motion.div
        animate={{
          boxShadow: [
            "0 0 20px rgba(139, 92, 246, 0.2)",
            "0 0 40px rgba(139, 92, 246, 0.5)",
            "0 0 20px rgba(139, 92, 246, 0.2)",
          ],
        }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="inline-block p-4 bg-white rounded-2xl mx-auto"
      >
        <canvas ref={canvasRef} className="rounded-xl" />
      </motion.div>

      <p className="text-xs text-muted-foreground mt-4">
        Show this QR code to the admin for attendance verification
      </p>
      <p className="text-xs text-primary font-medium mt-1">
        ID: {profile.roll_number || profile.id}
      </p>
    </GlassCard>
  );
}