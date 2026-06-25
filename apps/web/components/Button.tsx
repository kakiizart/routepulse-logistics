import Link from 'next/link';

type Variant = 'primary' | 'ghost' | 'subtle' | 'success';
type Size = 'sm' | 'md';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-navy-900 text-white hover:bg-navy-800',
  ghost: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  subtle: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
};

const SIZES: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2',
};

export function buttonClasses(variant: Variant = 'ghost', size: Size = 'md') {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children?: React.ReactNode;
  'aria-label'?: string;
  title?: string;
}

export function Button({
  variant = 'ghost',
  size = 'md',
  className = '',
  children,
  disabled,
  onClick,
  ...aria
}: CommonProps & { disabled?: boolean; onClick?: React.MouseEventHandler<HTMLButtonElement> }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${buttonClasses(variant, size)} ${className}`}
      {...aria}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = 'ghost',
  size = 'md',
  className = '',
  children,
  ...aria
}: CommonProps & { href: string }) {
  return (
    <Link href={href as never} className={`${buttonClasses(variant, size)} ${className}`} {...aria}>
      {children}
    </Link>
  );
}
