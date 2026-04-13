import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Eye, EyeOff, User, ArrowRight, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";

const ADMIN_SECRET_ID = "messpro-admin-2024";
const ADMIN_SECRET_PASS = "admin@mess#secure";

export default function Landing() {
  const [mode, setMode] = useState(null); // null | "admin"
  const [secretId, setSecretId] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (secretId === ADMIN_SECRET_ID && password === ADMIN_SECRET_PASS) {
      localStorage.setItem("admin_authenticated", "true");
      // Must do a real base44 login so API calls have auth token and can fetch ALL students
      base44.auth.redirectToLogin(window.location.origin + "/admin");
    } else {
      setError("Invalid credentials. Please try again.");
    }
  };

  const handleStudentLogin = () => {
    base44.auth.redirectToLogin(window.location.origin + "/");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 60% 20%, #3a2800 0%, #1a1200 40%, #0a0800 100%)" }}>
      
      {/* Background glow effects */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, #f59e0b 0%, transparent 70%)", transform: "translate(30%, -30%)" }} />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #f59e0b 0%, transparent 70%)", transform: "translate(-30%, 30%)" }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-2xl relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="flex items-center justify-center gap-3 mb-6"
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}>
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-widest uppercase">Brothers Messify</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-5xl sm:text-6xl font-black mb-4 text-white leading-tight"
          >
            Smart <span style={{ color: "#f59e0b" }}>Mess</span> System
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-gray-400 text-base max-w-md mx-auto"
          >
            Premium mess management with secure QR attendance and real-time tracking.
          </motion.p>
        </div>

        <AnimatePresence mode="wait">
          {/* Portal Selection */}
          {mode === null && (
            <motion.div
              key="select"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-5"
            >
              {/* Student Portal */}
              <motion.button
                whileHover={{ scale: 1.02, y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleStudentLogin}
                className="group relative p-8 rounded-2xl border text-left transition-all duration-300 overflow-hidden"
                style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.1)" }}
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: "linear-gradient(135deg, rgba(245,158,11,0.08), transparent)" }} />
                
                <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6"
                  style={{ background: "rgba(245,158,11,0.15)" }}>
                  <User className="w-8 h-8" style={{ color: "#f59e0b" }} />
                </div>
                
                <h2 className="text-white font-black text-xl uppercase tracking-wider mb-3">Student Portal</h2>
                <p className="text-gray-400 text-xs uppercase tracking-widest leading-relaxed mb-6">
                  Access your mess account, view plans, and generate your QR code.
                </p>
                
                <div className="flex items-center gap-2" style={{ color: "#f59e0b" }}>
                  <span className="text-sm font-bold uppercase tracking-widest">Enter Portal</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </motion.button>

              {/* Admin Access */}
              <motion.button
                whileHover={{ scale: 1.02, y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setMode("admin")}
                className="group relative p-8 rounded-2xl border text-left transition-all duration-300 overflow-hidden"
                style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.1)" }}
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: "linear-gradient(135deg, rgba(239,68,68,0.08), transparent)" }} />
                
                <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6"
                  style={{ background: "rgba(239,68,68,0.15)" }}>
                  <Shield className="w-8 h-8 text-red-400" />
                </div>
                
                <h2 className="text-white font-black text-xl uppercase tracking-wider mb-3">Admin Access</h2>
                <p className="text-gray-400 text-xs uppercase tracking-widest leading-relaxed mb-6">
                  Manage students, verify attendance, and control system settings.
                </p>
                
                <div className="flex items-center gap-2 text-red-400">
                  <span className="text-sm font-bold uppercase tracking-widest">Secure Login</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </motion.button>
            </motion.div>
          )}

          {/* Admin Login Form */}
          {mode === "admin" && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              className="max-w-md mx-auto p-8 rounded-2xl border"
              style={{ background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)" }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(239,68,68,0.2)" }}>
                  <Lock className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <h2 className="text-white font-bold text-lg">Admin Login</h2>
                  <p className="text-gray-500 text-xs">Authorized personnel only</p>
                </div>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-400 mb-1.5 block uppercase tracking-wider">Secret ID</label>
                  <Input
                    type="text"
                    value={secretId}
                    onChange={(e) => { setSecretId(e.target.value); setError(""); }}
                    placeholder="Enter secret ID"
                    className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-gray-600"
                    autoComplete="off"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-400 mb-1.5 block uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <Input
                      type={showPass ? "text" : "password"}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(""); }}
                      placeholder="Enter password"
                      className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-gray-600 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-red-400 text-center"
                  >
                    {error}
                  </motion.p>
                )}

                <Button
                  type="submit"
                  className="w-full rounded-xl font-bold uppercase tracking-wider py-3 text-black"
                  style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}
                >
                  Access Admin Panel
                </Button>
              </form>

              <button
                onClick={() => { setMode(null); setError(""); setSecretId(""); setPassword(""); }}
                className="mt-4 w-full text-xs text-gray-500 hover:text-gray-300 transition-colors text-center"
              >
                ← Back to Portal Selection
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center text-gray-600 text-xs uppercase tracking-widest mt-12"
        >
          Powered by Smart Messify
        </motion.p>
      </motion.div>
    </div>
  );
}