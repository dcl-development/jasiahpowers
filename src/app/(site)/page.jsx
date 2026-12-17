import HomePage from '@/components/HomePage'
import { sanityFetch } from '@/lib/sanity'
import {
  bookHomeAnnouncementQuery,
  bookPageQuery,
  homePageQuery,
  projectsQuery,
  siteSettingsQuery,
} from '@/lib/queries'
import { youtubeId } from '@/lib/site'

export const revalidate = 60

export default async function Page() {
  const [home, allProjects, settings, book, bookDetails] = await Promise.all([
    sanityFetch(homePageQuery),
    sanityFetch(projectsQuery),
    sanityFetch(siteSettingsQuery),
    sanityFetch(bookHomeAnnouncementQuery),
    sanityFetch(bookPageQuery),
  ])

  const picked = (home?.featuredProjects || []).filter((project) => project?._id)
  const projects = picked.length ? picked : allProjects || []

  return (
    <HomePage
      title={settings?.title || 'Jasiah Powers'}
      videoId={youtubeId(home?.featuredVideo?.videoId)}
      welcomeMessage={home?.welcomeMessage || ''}
      projects={projects}
      bookPhotos={bookDetails?.photos || []}
      showAnnouncement={Boolean(book?.showHomeAnnouncement)}
      announcementText={book?.homeAnnouncementText?.trim() || ''}
    />
  )
}
