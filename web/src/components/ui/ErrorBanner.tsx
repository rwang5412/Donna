import { AlertBanner } from "@/components/ui/AlertBanner";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return <AlertBanner variant="error" message={message} onRetry={onRetry} />;
}
