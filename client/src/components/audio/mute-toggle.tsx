import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeechMuted } from "@/hooks/use-speech-muted";

export const MuteToggle = ({ className }: { className?: string }) => {
  const [muted, setMuted] = useSpeechMuted();

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={() => setMuted(!muted)}
      aria-label={muted ? "Unmute interviewer voice" : "Mute interviewer voice"}
      aria-pressed={muted}
      title={muted ? "Unmute" : "Mute"}
    >
      {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
    </Button>
  );
};
