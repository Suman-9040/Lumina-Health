"use client";

type TimeSlotProps = {
  time: string;
  available: boolean;
  selected: boolean;
  onSelect: () => void;
};

export function TimeSlot({ time, available, selected, onSelect }: TimeSlotProps) {
  const disabled = !available && !selected;

  const classes = selected
    ? "bg-accent text-on-accent border-accent"
    : available
      ? "bg-secondary-container text-primary border-secondary-container hover:bg-secondary-fixed-dim"
      : "bg-surface-container-low text-on-surface-variant/40 border-surface-container-low line-through";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      aria-pressed={selected}
      className={`px-md py-sm rounded-md border font-label-md text-label-md transition-transform active:scale-95 ${
        disabled ? "cursor-not-allowed" : "cursor-pointer"
      } ${classes}`}
    >
      {time}
    </button>
  );
}
