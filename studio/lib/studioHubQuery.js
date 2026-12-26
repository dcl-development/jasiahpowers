import {BOOK_PAGE_ID, HOME_PAGE_ID, PHOTOS_ID, SITE_SETTINGS_ID} from './documentIds'

export const studioHubQuery = `{
  "book": *[_type == "bookPage"][0]{
    pauseSales,
    startingInventory,
    showHomeAnnouncement,
    homeAnnouncementText
  },
  "drafts": {
    "homePage": defined(*[_id == "drafts.${HOME_PAGE_ID}"][0]._id),
    "photoGallery": defined(*[_id == "drafts.${PHOTOS_ID}"][0]._id),
    "bookPage": defined(*[_id == "drafts.${BOOK_PAGE_ID}"][0]._id),
    "siteSettings": defined(*[_id == "drafts.${SITE_SETTINGS_ID}"][0]._id)
  }
}`