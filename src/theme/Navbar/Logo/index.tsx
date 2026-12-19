import React, {type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useThemeConfig} from '@docusaurus/theme-common';

/**
 * The brand mark, the stacked CROWDED KINGDOMS wordmark and the site title ("Docs", or
 * "Docs · dev" on a non-production tier, which must stay visible). Drawn inline so the
 * mark follows the theme color and the wordmark uses the site's Montserrat.
 */
export default function NavbarLogo(): ReactNode {
  const {navbar: {title}} = useThemeConfig();
  return (
    <Link to={useBaseUrl('/')} className="navbar__brand ck-logo" aria-label={`Crowded Kingdoms ${title ?? 'Docs'}`}>
      <svg className="ck-logo__mark" viewBox="0 0 124.272 213.333" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M0 0 L0 82.848 L124.272 82.848 L124.272 0 L93.204 31.068 L62.136 0 L31.068 31.068 Z M0 89.061 L0 213.333 L124.272 213.333 L124.272 161.553 L93.204 192.621 L51.780 151.197 L93.204 109.773 L124.272 140.841 L124.272 89.061 Z" />
      </svg>
      <span className="ck-logo__word" aria-hidden="true">
        Crowded<b>Kingdoms</b>
      </span>
      {title ? <strong className="navbar__title ck-logo__title">{title}</strong> : null}
    </Link>
  );
}
