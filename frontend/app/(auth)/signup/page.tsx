"use client";

import { useState } from "react";
import Link from "next/link";
import { User, Mail, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { UserRole } from "@/types";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ApiRequestError } from "@/lib/api";

const ROLE_OPTIONS = [
  { value: UserRole.Patient, label: "Patient" },
  { value: UserRole.Nurse, label: "Nurse" },
  { value: UserRole.Doctor, label: "Doctor" },
  { value: UserRole.Lab, label: "Lab Technician" },
];

export default function SignupPage() {
  const { signup, isLoading } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.Patient);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    try {
      await signup({ email, password, full_name: fullName, role });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.detail);
      } else {
        setError("Signup failed. Please try again.");
      }
    }
  };

  return (
    <Card>
      <CardContent>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-text-primary">Create your account</h2>
          <p className="text-sm text-text-muted mt-1">Join MediCore to get started</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Dr. Jane Smith"
            autoComplete="name"
            required
            leftIcon={<User className="h-4 w-4" />}
          />

          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@hospital.com"
            autoComplete="email"
            required
            leftIcon={<Mail className="h-4 w-4" />}
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 8 characters"
            autoComplete="new-password"
            required
            leftIcon={<Lock className="h-4 w-4" />}
            hint="Must be at least 8 characters"
          />

          <Select
            label="Your Role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            options={ROLE_OPTIONS}
          />

          {error && (
            <div className="rounded-lg bg-error-light border border-error px-4 py-3">
              <p className="text-sm text-error">{error}</p>
            </div>
          )}

          <div className="bg-bg border border-border rounded-lg px-4 py-3">
            <p className="text-xs text-text-muted">
              Admin accounts must be created by an existing administrator. If you are an admin, contact your system administrator.
            </p>
          </div>

          <Button type="submit" isLoading={isLoading} className="w-full" size="lg">
            Create Account
          </Button>
        </form>

        <div className="mt-4 text-center">
          <p className="text-sm text-text-muted">
            Already have an account?{" "}
            <Link href="/login" className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
