import { BrandMark } from "@/components/brand/brand-mark";
import { cn, getRoleName } from "@/lib";

/** The interviewer is the logo: it sits centered and glows while it speaks. */
export const ChatHeader = ({ role, isSpeaking }: { role: string; isSpeaking: boolean }) => (
  <div className="bg-card border-b border-border/50 py-10">
    <div className="max-w-5xl mx-auto px-4 flex flex-col items-center">
      <BrandMark
        className={cn(
          "w-28 h-28 rounded-3xl transition-shadow duration-500",
          isSpeaking
            ? "animate-glow-pulse"
            : "shadow-[0_0_24px_4px_hsl(var(--primary)/0.3)]"
        )}
        iconClassName="w-14 h-14"
      />
    </div>
  </div>
);
