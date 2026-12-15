/** The mark: an open book with one line underlined in red. Same drawing as public/favicon.svg. */
export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M16 8.5C12.4 6.3 7.6 5.7 3.5 6.6v17.6c4.1-.9 8.9-.3 12.5 2.3 3.6-2.6 8.4-3.2 12.5-2.3V6.6C24.4 5.7 19.6 6.3 16 8.5Z" fill="var(--paper, #f5efe3)" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M16 8.5v18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6.5 11h6.4M6.5 14.2h6.4M6.5 17.4h5M19.1 11h6.4M19.1 14.2h6.4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
      <path d="M18.6 18.3c2.4-.9 5-.5 7.4-.9" stroke="#a8321d" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
