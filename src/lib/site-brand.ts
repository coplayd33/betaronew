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

export async function saveSiteBrandToFirestore(brand: SiteBrand): Promise<void> {
  const { db } = await import('$lib/firebase')
  const { doc, setDoc, serverTimestamp } = await import('firebase/firestore')
  await setDoc(doc(db, 'settings', 'siteBrand'), { ...brand, updatedAt: serverTimestamp() }, { merge: true })
}

export async function getSiteBrandFromFirestore(): Promise<SiteBrand | null> {
  const { db } = await import('$lib/firebase')
  const { doc, getDoc } = await import('firebase/firestore')
  const snapshot = await getDoc(doc(db, 'settings', 'siteBrand'))
  return snapshot.exists() ? { ...defaultSiteBrand, name: String(snapshot.data().name || ''), logoUrl: String(snapshot.data().logoUrl || '') } : null
}
