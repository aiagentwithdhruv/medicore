import { Activity } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
          <Activity className="h-6 w-6 text-white" />
        </div>
        <div className="text-center">
          <h1 className="text-xl font-bold text-text-primary">MediCore</h1>
          <p className="text-sm text-text-muted">AI Medical Assistant & Patient Monitoring</p>
        </div>
      </div>
      <div className="w-full max-w-md">
        {children}
      </div>
      <p className="mt-8 text-xs text-text-muted text-center">
        For authorized clinical staff and patients only. &copy; {new Date().getFullYear()} MediCore
      </p>
    </div>
  );
}
