import { BrandMark } from "@/components/brand/brand-mark";
import { cn } from "@/lib";
import { InterviewProgress } from "@/services/api";

/** The interviewer is the logo: it sits centered and glows while it speaks. */
export const ChatHeader = ({
  isSpeaking,
  progress,
  isEnded,
}: {
  isSpeaking: boolean;
  progress: InterviewProgress | null;
  isEnded: boolean;
}) => (
  <div className="bg-card border-b border-border/50 py-4">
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
      {progress && (
        <>
          {/* Display only: the interviewer picks the order. */}
          <ol className="mt-8 flex flex-wrap justify-center gap-2" aria-label="Interview areas">
            {progress.dimensions.map((name, index) => {
              const asked = progress.questionCounts[index];
              const isCurrent = !isEnded && index + 1 === progress.dimensionIndex;
              const isDone = asked >= progress.questionsPerDimension && !isCurrent;
              return (
                <li
                  key={name}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "select-none rounded-full border px-3 py-1 text-xs font-medium",
                    isCurrent && "border-primary bg-primary text-primary-foreground",
                    isDone && "border-primary/40 bg-primary/10 text-foreground",
                    !isCurrent && !isDone && "border-border text-muted-foreground"
                  )}
                >
                  {name}{" "}
                  <span className="opacity-70">
                    {asked}/{progress.questionsPerDimension}
                  </span>
                </li>
              );
            })}
          </ol>
          {!isEnded && (
            <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
              {progress.dimension}: question {progress.questionInDimension} of {progress.questionsPerDimension}
            </p>
          )}
        </>
      )}
    </div>
  </div>
);
