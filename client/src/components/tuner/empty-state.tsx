import { Music } from "lucide-react";

export function EmptyState() {
  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center p-6 z-40" data-testid="empty-state">
      <div className="text-center space-y-4 max-w-sm">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto">
          <Music className="w-12 h-12 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Ready to Tune</h3>
          <p className="text-muted-foreground">
            Play a single note to begin tuning your instrument.
          </p>
        </div>
      </div>
    </div>
  );
}
