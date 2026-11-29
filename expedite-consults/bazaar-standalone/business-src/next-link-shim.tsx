import React from 'react';

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string | { pathname?: string };
  children?: React.ReactNode;
}

export default function Link({ href, children, ...rest }: LinkProps) {
  const raw = typeof href === 'string' ? href : href?.pathname || '/';
  let mapped = raw;
  if (raw === '/?view=market') mapped = '/';
  else if (raw === '/live') mapped = '/#gaming';
  else if (raw === '/business') mapped = '/business';
  return (
    <a href={mapped} {...rest}>
      {children}
    </a>
  );
}
