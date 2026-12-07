import { BookOpen } from "lucide-react";

const SERIF_FONT = {
  fontFamily: 'Georgia, Cambria, "Times New Roman", Times, serif',
};

export function NoteCraftLogo({
  size = "md",
  light = false,
  bare = false,
}: {
  size?: "sm" | "md" | "lg";
  light?: boolean;
  bare?: boolean;
}) {
  const iconBox =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-10 w-10 rounded-xl"
        : "h-9 w-9 rounded-xl";
  const textSize =
    size === "sm"
      ? "text-[17px]"
      : size === "lg"
        ? "text-[22px]"
        : "text-[20px]";

  return (
    <span className="inline-flex items-center gap-2.5">
      {bare ? (
        <BookOpen
          size={size === "sm" ? 19 : size === "lg" ? 26 : 23}
          strokeWidth={2}
          className={light ? "text-white" : "text-[#063729]"}
        />
      ) : (
        <span
          className={`grid ${iconBox} shrink-0 place-items-center ${
            light
              ? "bg-white/10 text-white ring-1 ring-white/15"
              : "bg-[#145A43] text-white shadow-xs"
          }`}
        >
          <BookOpen size={size === "sm" ? 15 : size === "lg" ? 19 : 17} strokeWidth={1.9} />
        </span>
      )}
      <span
        style={SERIF_FONT}
        className={`${textSize} font-semibold tracking-[-0.01em] ${
          light ? "text-white" : "text-[#1F2937] dark:text-[#F3F4F6]"
        }`}
      >
        NoteCraft
      </span>
    </span>
  );
}
