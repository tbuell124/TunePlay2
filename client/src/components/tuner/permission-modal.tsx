import { Mic } from "lucide-react";

interface PermissionModalProps {
  onRequestPermission: () => void;
  onClose: () => void;
}

export function PermissionModal({ onRequestPermission, onClose }: PermissionModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" data-testid="permission-modal">
      <div className="bg-card rounded-2xl p-6 max-w-sm w-full space-y-4">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto">
            <Mic className="w-8 h-8 text-primary-foreground" />
          </div>
          <h3 className="text-lg font-semibold">Allow Microphone Access</h3>
          <p className="text-sm text-muted-foreground">
            We only process audio on your device. Nothing is recorded or uploaded.
          </p>
        </div>
        
        <div className="space-y-2">
          <button
            data-testid="button-allow-microphone"
            className="w-full h-12 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
            onClick={onRequestPermission}
          >
            Allow Microphone
          </button>
          <button
            data-testid="button-privacy-info"
            className="w-full h-10 text-muted-foreground hover:text-foreground transition-colors text-sm"
            onClick={onClose}
          >
            Why we need this
          </button>
        </div>
      </div>
    </div>
  );
}
