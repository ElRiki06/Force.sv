type IconName = "menu" | "search" | "bag" | "close";

export function NavIcon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "menu" ? <path d="M4 8h16M4 16h11" /> : null}
      {name === "search" ? (
        <>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 4 4" />
        </>
      ) : null}
      {name === "bag" ? (
        <>
          <path d="M5 8h14l1 13H4L5 8Z" />
          <path d="M8 9V6a4 4 0 0 1 8 0v3" />
        </>
      ) : null}
      {name === "close" ? <path d="m6 6 12 12M18 6 6 18" /> : null}
    </svg>
  );
}
