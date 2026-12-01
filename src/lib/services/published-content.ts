import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '$lib/firebase'

export type PublishedApp = {
  id: string
  name: string
  summary: string
  description: string
  coverImage: string
  logoImage: string
  downloadUrl: string
  version: string
  isPublished: boolean
  ratingTotal: number
  ratingCount: number
  createdAt?: string
  updatedAt?: string
}

export type PublishedPost = {
  id: string
  type: 'lesson' | 'culture'
  title: string
  description: string
  images: string[]
  titleColor: string
  titleFont: string
  isPublished: boolean
  createdAt?: string
  updatedAt?: string
}

export type AppComment = {
  id: string
  appId: string
  userId: string
  authorName: string
  body: string
  createdAt?: string
}

function asDate(value: unknown): string | undefined {
  const timestamp = value as { toDate?: () => Date } | null
  if (timestamp?.toDate) return timestamp.toDate().toISOString()
  return typeof value === 'string' ? value : undefined
}

function mapApp(id: string, data: DocumentData): PublishedApp {
  return {
    id,
    name: String(data.name || ''),
    summary: String(data.summary || ''),
    description: String(data.description || ''),
    coverImage: String(data.coverImage || ''),
    logoImage: String(data.logoImage || ''),
    downloadUrl: String(data.downloadUrl || ''),
    version: String(data.version || ''),
    isPublished: data.isPublished === true,
    ratingTotal: Number(data.ratingTotal || 0),
    ratingCount: Number(data.ratingCount || 0),
    createdAt: asDate(data.createdAt),
    updatedAt: asDate(data.updatedAt),
  }
}

function mapPost(id: string, data: DocumentData): PublishedPost {
  return {
    id,
    type: data.type === 'culture' ? 'culture' : 'lesson',
    title: String(data.title || ''),
    description: String(data.description || ''),
    images: Array.isArray(data.images) ? data.images.filter((image): image is string => typeof image === 'string') : [],
    titleColor: String(data.titleColor || '#103e81'),
    titleFont: String(data.titleFont || 'Koulen'),
    isPublished: data.isPublished === true,
    createdAt: asDate(data.createdAt),
    updatedAt: asDate(data.updatedAt),
  }
}

export async function listApps(publishedOnly = true): Promise<PublishedApp[]> {
  const snapshot = await getDocs(collection(db, 'apps'))
  return snapshot.docs
    .map((item) => mapApp(item.id, item.data()))
    .filter((item) => !publishedOnly || item.isPublished)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
}

export async function getApp(id: string): Promise<PublishedApp | null> {
  const snapshot = await getDoc(doc(db, 'apps', id))
  return snapshot.exists() ? mapApp(snapshot.id, snapshot.data()) : null
}

export async function saveApp(app: Omit<PublishedApp, 'id' | 'createdAt' | 'updatedAt' | 'ratingTotal' | 'ratingCount'>, id?: string): Promise<string> {
  const payload = { ...app, updatedAt: serverTimestamp() }
  if (id) {
    await updateDoc(doc(db, 'apps', id), payload)
    return id
  }
  const created = await addDoc(collection(db, 'apps'), {
    ...payload,
    ratingTotal: 0,
    ratingCount: 0,
    createdAt: serverTimestamp(),
  })
  return created.id
}

export async function listPosts(type?: PublishedPost['type'], publishedOnly = true): Promise<PublishedPost[]> {
  const snapshot = await getDocs(collection(db, 'posts'))
  return snapshot.docs
    .map((item) => mapPost(item.id, item.data()))
    .filter((item) => (!type || item.type === type) && (!publishedOnly || item.isPublished))
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
}

export async function getPost(id: string): Promise<PublishedPost | null> {
  const snapshot = await getDoc(doc(db, 'posts', id))
  return snapshot.exists() ? mapPost(snapshot.id, snapshot.data()) : null
}

export async function savePost(post: Omit<PublishedPost, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Promise<string> {
  const payload = { ...post, updatedAt: serverTimestamp() }
  if (id) {
    await updateDoc(doc(db, 'posts', id), payload)
    return id
  }
  const created = await addDoc(collection(db, 'posts'), { ...payload, createdAt: serverTimestamp() })
  return created.id
}

export async function listAppComments(appId: string): Promise<AppComment[]> {
  const snapshot = await getDocs(collection(db, 'appComments'))
  return snapshot.docs
    .map((item) => ({
      id: item.id,
      appId: String(item.data().appId || ''),
      userId: String(item.data().userId || ''),
      authorName: String(item.data().authorName || 'អ្នកប្រើប្រាស់'),
      body: String(item.data().body || ''),
      createdAt: asDate(item.data().createdAt),
    }))
    .filter((comment) => comment.appId === appId)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
}

export async function addAppComment(comment: Omit<AppComment, 'id' | 'createdAt'>): Promise<void> {
  await addDoc(collection(db, 'appComments'), { ...comment, createdAt: serverTimestamp() })
}
