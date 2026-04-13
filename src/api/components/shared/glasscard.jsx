import React from "react";
import { motion } from "framer-motion";

export default function GlassCard({ children, className = "", animate = true, delay = 0, onClick }) {
  const Wrapper = animate ? motion.div : "div";
  const props = animate ? {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay, ease: "easeOut" }
  } : {};

  return (
    <Wrapper
      {...props}
      onClick={onClick}
      className={`glass rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300 ${className}`}
    >
      {children}
    </Wrapper>
  );
}