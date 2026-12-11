export function MartabakLogo({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="martabakGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F59E0B" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#martabakGrad)" />
      <path d="M9 22C9 15.9249 13.9249 11 20 11C26.0751 11 31 15.9249 31 22H9Z" fill="#FEF3C7" />
      <path d="M9 22H31L28.5 28.5C28.1 29.4 27.2 30 26.2 30H13.8C12.8 30 11.9 29.4 11.5 28.5L9 22Z" fill="#78350F" />
      <circle cx="16" cy="17.5" r="1.4" fill="#92400E" />
      <circle cx="21" cy="15.5" r="1.4" fill="#92400E" />
      <circle cx="24.5" cy="18.2" r="1.4" fill="#92400E" />
    </svg>
  );
}
