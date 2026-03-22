"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Settings, Activity, Bell, Shield } from "lucide-react";

export default function AdminSettingsPage() {
  const [heartRateMax, setHeartRateMax] = useState("120");
  const [heartRateMin, setHeartRateMin] = useState("40");
  const [spo2Min, setSpo2Min] = useState("90");
  const [tempMax, setTempMax] = useState("38.5");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    // API call stub
    await new Promise((res) => setTimeout(res, 800));
    setIsSaving(false);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">System Settings</h1>
        <p className="text-sm text-text-muted mt-1">Configure AI thresholds and system parameters</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-error" />
            <CardTitle>Alert Thresholds</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Heart Rate Min (bpm)"
              type="number"
              value={heartRateMin}
              onChange={(e) => setHeartRateMin(e.target.value)}
            />
            <Input
              label="Heart Rate Max (bpm)"
              type="number"
              value={heartRateMax}
              onChange={(e) => setHeartRateMax(e.target.value)}
            />
          </div>
          <Input
            label="SpO2 Minimum (%)"
            type="number"
            value={spo2Min}
            onChange={(e) => setSpo2Min(e.target.value)}
          />
          <Input
            label="Temperature Max (°C)"
            type="number"
            value={tempMax}
            onChange={(e) => setTempMax(e.target.value)}
          />
        </CardContent>
        <CardFooter>
          <Button onClick={handleSave} isLoading={isSaving}>
            Save Thresholds
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-warning-dark" />
            <CardTitle>Notification Settings</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: "Email notifications for critical alerts", checked: true },
            { label: "SMS notifications for emergency alerts", checked: true },
            { label: "Push notifications for all alerts", checked: false },
          ].map((setting) => (
            <label key={setting.label} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked={setting.checked}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-sm text-text-primary">{setting.label}</span>
            </label>
          ))}
        </CardContent>
        <CardFooter>
          <Button onClick={handleSave} isLoading={isSaving}>
            Save Notification Settings
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <CardTitle>AI Configuration</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="AI Model Version"
            value="gpt-4o"
            readOnly
            hint="Contact support to change the AI model"
          />
          <Input
            label="Analysis Confidence Threshold"
            type="number"
            defaultValue="0.7"
            min="0"
            max="1"
            step="0.05"
            hint="Minimum confidence score to display analysis results (0.0–1.0)"
          />
        </CardContent>
        <CardFooter>
          <Button onClick={handleSave} isLoading={isSaving}>
            Save AI Settings
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
