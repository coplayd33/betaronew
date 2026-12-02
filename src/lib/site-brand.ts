export type SiteBrand = {
  name: string
  logoUrl: string
}

const BRAND_KEY = 'betaronew-site-brand'

export const defaultSiteBrand: SiteBrand = {
  name: 'បេតារូ',
  logoUrl: ''
}

export function getSiteBrand(): SiteBrand {
  if (typeof window === 'undefined') return defaultSiteBrand
  try {
    const saved = window.localStorage.getItem(BRAND_KEY)
    return saved ? { ...defaultSiteBrand, ...JSON.parse(saved) } : defaultSiteBrand
  } catch {
    return defaultSiteBrand
  }
}

export function saveSiteBrand(brand: SiteBrand): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(BRAND_KEY, JSON.stringify(brand))
}
