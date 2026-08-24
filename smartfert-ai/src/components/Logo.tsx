export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      {/* soil mound */}
      <path d="M4 34c4-3 8-3 12-1s8 2 12 0 8-2 12 1v6H4v-6z" fill="#795548" />
      <path d="M4 34c4-3 8-3 12-1s8 2 12 0 8-2 12 1" stroke="#E8DDC7" strokeWidth="1" strokeLinecap="round" opacity="0.5" />

      {/* seedling stem */}
      <path d="M24 34V17" stroke="#2E7D32" strokeWidth="2.4" strokeLinecap="round" />
      {/* leaves */}
      <path d="M24 24c-5-1-8-5-7-10 5 0 8 4 7 10z" fill="#66BB6A" />
      <path d="M24 20c5-1 8-5 7-9-5 0-8 3-7 9z" fill="#2E7D32" />

      {/* AI data nodes orbiting - precision agriculture / IoT concept */}
      <circle cx="10" cy="14" r="2.2" fill="#A5D66A" />
      <circle cx="38" cy="12" r="2.2" fill="#A5D66A" />
      <circle cx="40" cy="26" r="2" fill="#66BB6A" />
      <path d="M10 14L24 20M38 12L24 17M40 26L26 22" stroke="#A5D66A" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}
