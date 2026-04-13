import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { User, Camera, Save, Phone, Mail, Hash } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import GlassCard from "@/components/shared/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { CardSkeleton } from "@/components/shared/LoadingSkeleton";

export default function StudentProfile() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    roll_number: "",
    photo_url: "",
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: profiles, isLoading } = useQuery({
    queryKey: ["my-profile", user?.email],
    queryFn: () => base44.entities.StudentProfile.filter({ user_email: user.email }),
    enabled: !!user?.email,
  });

  const profile = profiles?.[0];

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
        roll_number: profile.roll_number || "",
        photo_url: profile.photo_url || "",
      });
    } else if (user) {
      setForm(prev => ({
        ...prev,
        full_name: user.full_name || "",
      }));
    }
  }, [profile, user]);

  const isLocked = !!profile && !profile.can_edit_profile;

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (profile) {
        await base44.entities.StudentProfile.update(profile.id, { ...form, can_edit_profile: false });
      } else {
        await base44.entities.StudentProfile.create({
          ...form,
          user_email: user.email,
          can_edit_profile: false,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast({ title: "Profile Saved!", description: "Your profile has been updated successfully." });
    },
  });

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(prev => ({ ...prev, photo_url: file_url }));
    setUploading(false);
  };

  if (isLoading) return <CardSkeleton />;

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <PageHeader title="My Profile" icon={User} subtitle="Manage your student profile" />

      <GlassCard>
        <div className="flex flex-col items-center mb-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden">
              {form.photo_url ? (
                <img src={form.photo_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="w-10 h-10 text-white" />
              )}
            </div>
            <label className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center cursor-pointer hover:bg-primary/90 transition-colors">
              <Camera className="w-4 h-4" />
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            </label>
          </div>
          {uploading && <p className="text-xs text-primary mt-2">Uploading...</p>}
        </div>

        {isLocked && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-sm flex items-center gap-2">
            <span className="text-lg">🔒</span>
            <span>Profile is locked. Contact admin to make changes.</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium mb-1.5">
              <User className="w-4 h-4 text-muted-foreground" />
              Full Name
            </Label>
            <Input
              value={form.full_name}
              onChange={(e) => setForm(prev => ({ ...prev, full_name: e.target.value }))}
              placeholder="Enter your full name"
              className="rounded-xl"
              disabled={isLocked}
            />
          </div>
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium mb-1.5">
              <Phone className="w-4 h-4 text-muted-foreground" />
              Phone Number
            </Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="Enter your phone number"
              className="rounded-xl"
              disabled={isLocked}
            />
          </div>
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium mb-1.5">
              <Mail className="w-4 h-4 text-muted-foreground" />
              Email
            </Label>
            <Input value={user?.email || ""} disabled className="rounded-xl bg-muted" />
          </div>
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium mb-1.5">
              <Hash className="w-4 h-4 text-muted-foreground" />
              Roll Number / Student ID
            </Label>
            <Input
              value={form.roll_number}
              onChange={(e) => setForm(prev => ({ ...prev, roll_number: e.target.value }))}
              placeholder="Enter your roll number"
              className="rounded-xl"
              disabled={isLocked}
            />
          </div>
        </div>

        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !form.full_name || isLocked}
          className="w-full mt-6 bg-gradient-to-r from-primary to-accent text-white rounded-xl font-semibold py-3 disabled:opacity-50"
        >
          <Save className="w-4 h-4 mr-2" />
          {saveMutation.isPending ? "Saving..." : isLocked ? "Profile Locked" : "Save Profile"}
        </Button>
      </GlassCard>
    </div>
  );
}