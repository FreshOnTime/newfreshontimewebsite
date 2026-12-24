import "./spinner.css";

interface SpinnerProps {
  color?: string;
}

export default function Spinner({ color = "#315b29" }: SpinnerProps) {
  return (
    <div
      className="w-12 h-12 spinner"
      style={{ borderTopColor: color }}
      role="status"
      aria-label="Loading"
    />
  );
}
