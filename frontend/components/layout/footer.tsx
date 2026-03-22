export function Footer() {
  return (
    <footer className="border-t border-border bg-surface px-6 py-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-text-muted">
          MediCore &copy; {new Date().getFullYear()} — AI Medical Assistant
        </p>
        <p className="text-xs text-text-muted">
          For clinical use only. Always consult a qualified healthcare professional.
        </p>
      </div>
    </footer>
  );
}
