import type { SVGProps } from "react";

export function CaretDownIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 10 6"
      width="1em"
      height="0.6em"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M0 0H10L5 6Z" />
    </svg>
  );
}
