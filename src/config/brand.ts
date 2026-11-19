export const BRAND_CONFIG = {
  name: 'promiseme.com',
  tagline: 'High-Graphics Manhwa, Voices & Community.',
  description:
    'Read vertical-scroll and PDF manhwa, publish your own high-resolution chapters, layer custom voiceovers, and join verification-free discussions.',
  supportEmail: 'creators@promiseme.com',
  defaultAccentHex: '#008744',
  versionLabel: 'Webtoon Creator Studio',
} as const;

export interface PricingTier {
  id: string;
  name: string;
  audience: string;
  monthlyPrice: number;
  annualPrice: number;
  ctaLabel: string;
  highlighted?: boolean;
  limits: string[];
}

export const PRICING_TIERS: PricingTier[] = [];
