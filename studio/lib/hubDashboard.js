import {
  BOOK_PAGE_ID,
  HOME_PAGE_ID,
  PHOTOS_ID,
  SITE_SETTINGS_ID,
} from './documentIds'

export function buildHubAttention(data) {
  if (!data) return []
  const items = []
  const book = data.book
  if (book?.pauseSales) {
    items.push({
      key: 'paused',
      text: 'Sales are paused on the Shop page',
      intent: {id: BOOK_PAGE_ID, type: 'bookPage'},
    })
  }
  const announcementOn = book?.showHomeAnnouncement === true
  const announcementText = String(book?.homeAnnouncementText || '').trim()
  if (announcementOn && !announcementText) {
    items.push({
      key: 'announcement',
      text: 'Homepage announcement is on but the text is empty',
      intent: {id: BOOK_PAGE_ID, type: 'bookPage'},
    })
  }
  const draftLabels = {
    homePage: 'Homepage has unpublished changes',
    photoGallery: 'Photos has unpublished changes',
    bookPage: 'Shop has unpublished changes',
    siteSettings: 'Site settings has unpublished changes',
  }
  const draftIds = {
    homePage: HOME_PAGE_ID,
    photoGallery: PHOTOS_ID,
    bookPage: BOOK_PAGE_ID,
    siteSettings: SITE_SETTINGS_ID,
  }
  const draftTypes = {
    homePage: 'homePage',
    photoGallery: 'photoGallery',
    bookPage: 'bookPage',
    siteSettings: 'siteSettings',
  }
  for (const [key, label] of Object.entries(draftLabels)) {
    if (data.drafts?.[key]) {
      items.push({
        key: `draft-${key}`,
        text: label,
        intent: {id: draftIds[key], type: draftTypes[key]},
      })
    }
  }
  return items
}

export function countUnpublishedSections(drafts) {
  if (!drafts) return 0
  return Object.values(drafts).filter(Boolean).length
}

export function shopStatusLine({book, stats}) {
  const paused = Boolean(book?.pauseSales)
  if (paused) {
    return {label: 'Sales paused', tone: 'caution'}
  }
  if (!stats?.inventoryKnown) {
    return {label: 'Sales count unavailable', tone: 'default'}
  }
  if (stats.remaining <= 0) {
    return {label: 'Sold out', tone: 'critical'}
  }
  return {label: 'On sale', tone: 'positive'}
}

export function formatCopiesSold(stats, startingFromSanity) {
  if (stats?.inventoryKnown) {
    const sold = stats.sold ?? 0
    const remaining = stats.remaining ?? 0
    return `${sold} sold · ${remaining} left`
  }
  const starting = Number(startingFromSanity)
  if (Number.isFinite(starting) && starting >= 0) {
    return `${starting} copies listed — sales count unavailable`
  }
  return 'Sales count unavailable'
}

export function announcementStatus(book) {
  const on = book?.showHomeAnnouncement === true
  const text = String(book?.homeAnnouncementText || '').trim()
  if (!on) return {label: 'Off', tone: 'default'}
  if (!text) return {label: 'On (needs text)', tone: 'caution'}
  return {label: 'On', tone: 'positive'}
}