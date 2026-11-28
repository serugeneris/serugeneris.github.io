// lib/site.mjs — site-wide constants, safe to import from client code (no fs).
export const SITE_URL = 'https://contrasentido.ar';
export const SITE_NAME = 'Contrasentido';
export const SITE_DESCRIPTION = 'Ensayos, lecturas y notas desde Buenos Aires.';
// Used as the home page title: "Contrasentido — ensayos, lecturas y notas desde Buenos Aires" (60 chars).
export const SITE_TAGLINE = 'ensayos, lecturas y notas desde Buenos Aires';
// 1200×630 social card; template and render script in scripts/og/.
export const DEFAULT_IMAGE = `${SITE_URL}/images/og-default.png`;
export const DEFAULT_IMAGE_ALT = 'Contrasentido: ensayos, lecturas y notas sobre política, educación, tecnología y cultura.';
