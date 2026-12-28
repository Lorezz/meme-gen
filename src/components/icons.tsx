import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={18}
      height={18}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={2}
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      {...props}
    >
      {children}
    </svg>
  );
}

export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M12 5v14M5 12h14' />
  </Icon>
);

export const DownloadIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M12 4v11M7 10l5 5 5-5M5 20h14' />
  </Icon>
);

export const UploadIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M12 20V9M7 14l5-5 5 5M5 4h14' />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M6 6l12 12M18 6L6 18' />
  </Icon>
);

export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' />
  </Icon>
);

export const CopyIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x='9' y='9' width='11' height='11' rx='2' />
    <path d='M5 15H4V4h11v1' />
  </Icon>
);

export const ShareIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M12 3v12M8 7l4-4 4 4' />
    <path d='M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7' />
  </Icon>
);

export const UndoIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M9 14L4 9l5-5' />
    <path d='M4 9h11a5 5 0 0 1 0 10h-3' />
  </Icon>
);

export const RedoIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d='M15 14l5-5-5-5' />
    <path d='M20 9H9a5 5 0 0 0 0 10h3' />
  </Icon>
);

export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx='11' cy='11' r='7' />
    <path d='M20 20l-3.5-3.5' />
  </Icon>
);

export const BlankIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x='4' y='4' width='16' height='16' rx='2' />
  </Icon>
);
