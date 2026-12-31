/** Moto de trabalho genérica, desenho próprio da Clube. Decorativo; pensado para fundo escuro. */
export function MotorcycleArt({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 196"
      className={className}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* rodas */}
      <g className="stroke-text-on-strong">
        <circle cx="66" cy="148" r="42" strokeWidth="9" />
        <circle cx="256" cy="148" r="42" strokeWidth="9" />
      </g>
      <g className="stroke-border-on-strong" strokeWidth="3">
        <circle cx="66" cy="148" r="33" />
        <circle cx="256" cy="148" r="33" />
        <path d="M66 116v64M34 148h64M43 125l46 46M89 125l-46 46" />
        <path d="M256 116v64M224 148h64M233 125l46 46M279 125l-46 46" />
      </g>
      {/* balança, quadro e motor */}
      <g className="stroke-text-on-strong-muted">
        <path d="M66 148h82" strokeWidth="8" />
        <path d="M72 142 92 98" strokeWidth="6" />
        <path d="M206 76 192 140 150 152 122 98" strokeWidth="7" />
      </g>
      <path
        d="M142 104h48l4 14-8 34a6 6 0 0 1-6 5h-34a8 8 0 0 1-8-8v-19z"
        className="fill-border-on-strong"
      />
      <path
        d="M146 113h42M147 121h42M148 129h38"
        className="stroke-surface-strong"
        strokeWidth="3"
      />
      <circle cx="154" cy="144" r="9" className="fill-text-on-strong-muted" />
      {/* escapamento */}
      <path d="M188 130c8 22-4 32-22 32h-34" className="stroke-text-on-strong" strokeWidth="6" />
      <path d="M134 162 52 154" className="stroke-text-on-strong" strokeWidth="12" />
      {/* garfo, para-lama e guidão */}
      <path d="M256 148 218 62" className="stroke-text-on-strong" strokeWidth="8" />
      <path d="M216 122a48 48 0 0 1 70-10" className="stroke-action" strokeWidth="7" />
      <path d="M218 62 210 40l-20-6" className="stroke-text-on-strong" strokeWidth="6" />
      <path d="M210 40l8-20" className="stroke-text-on-strong" strokeWidth="3" />
      <ellipse cx="220" cy="15" rx="10" ry="7" className="fill-text-on-strong" />
      {/* farol */}
      <path d="M222 50h14a13 13 0 0 1 0 28h-8z" className="fill-text-on-strong" />
      {/* rabeta, banco e tanque */}
      <path d="M40 84 118 88 126 106 92 102z" className="fill-action" />
      <path d="M36 74h26" className="stroke-text-on-strong" strokeWidth="5" />
      <path
        d="M54 72c22 0 34 6 50 6 18 0 24-4 38-4l6 18H92C76 92 62 86 54 72z"
        className="fill-text-on-strong"
      />
      <path
        d="M140 92c0-24 16-40 40-40 16 0 28 6 34 14l-6 22c-2 8-6 12-14 12h-46c-5 0-8-3-8-8z"
        className="fill-action"
      />
    </svg>
  );
}
