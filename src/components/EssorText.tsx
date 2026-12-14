import type { CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';

export const ESSOR_URL = 'https://essor.bj';
export const ESSOR_DOMAIN = 'essor.bj';

const ESSOR_DETECT_REGEX = /\bessor\.bj\b/i;

interface EssorDirectLinkProps {
  label?: string;
  className?: string;
  style?: CSSProperties;
  showIcon?: boolean;
  iconSize?: number;
}

export function EssorDirectLink({
  label = ESSOR_DOMAIN,
  className = 'underline underline-offset-4 decoration-current/60 hover:opacity-80 transition-opacity',
  style,
  showIcon = false,
  iconSize = 12,
}: EssorDirectLinkProps) {
  return (
    <a
      href={ESSOR_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={showIcon ? `inline-flex items-center gap-1 ${className}` : className}
      style={{ textTransform: 'none', ...style }}
    >
      <span>{label}</span>
      {showIcon && <ExternalLink size={iconSize} aria-hidden="true" className="flex-shrink-0" />}
    </a>
  );
}

interface EssorRichTextProps {
  text: string;
  linkClassName?: string;
  linkStyle?: CSSProperties;
  showIcon?: boolean;
  iconSize?: number;
}

export function EssorRichText({
  text,
  linkClassName,
  linkStyle,
  showIcon = false,
  iconSize = 12,
}: EssorRichTextProps) {
  if (!ESSOR_DETECT_REGEX.test(text)) {
    return <>{text}</>;
  }

  const parts = text.split(/(\bessor\.bj\b)/gi);
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === ESSOR_DOMAIN ? (
          <EssorDirectLink
            key={`${idx}-${part}`}
            label={part}
            className={linkClassName}
            style={linkStyle}
            showIcon={showIcon}
            iconSize={iconSize}
          />
        ) : (
          part
        )
      )}
    </>
  );
}
