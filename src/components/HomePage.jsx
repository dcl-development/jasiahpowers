import HomeBook from '@/components/book/HomeBook'
import BookHomeAnnouncement from '@/components/book/BookHomeAnnouncement'
import HomeIntro from '@/components/HomeIntro'
import FeaturedReel from '@/components/projects/FeaturedReel'
import Reveal from '@/components/motion/Reveal'

export default function HomePage({
  title,
  videoId,
  welcomeMessage,
  projects,
  showAnnouncement = false,
  announcementText = '',
}) {
  const message = welcomeMessage?.trim()

  return (
    <div className="home">
      <BookHomeAnnouncement
        enabled={showAnnouncement}
        announcementText={announcementText}
      />
      <HomeIntro />
      <h1 className="visually-hidden">{title}</h1>
      {message ? (
        <Reveal>
          <p className="welcome">{message}</p>
        </Reveal>
      ) : null}
      <div className="home-spotlight">
        <Reveal as="section" className="home-video" delay={1}>
          <h2 className="visually-hidden">Video</h2>
          <div className="home-video-float">
            <div className="home-video-yaw">
              <div className="home-video-plaque">
                <span className="home-video-edge home-video-edge--left" aria-hidden="true" />
                <span className="home-video-edge home-video-edge--right" aria-hidden="true" />
                <div className="home-video-award">
                  <div className="video-frame home-video-embed">
                    <iframe
                      src={`https://www.youtube.com/embed/${videoId}?rel=0`}
                      title="YouTube video player"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
        <Reveal as="section" className="home-book" delay={2}>
          <HomeBook />
        </Reveal>
      </div>
      <Reveal as="section" className="reel-section" delay={3}>
        <h2 className="visually-hidden">Featured work</h2>
        {projects?.length ? (
          <FeaturedReel projects={projects} />
        ) : (
          <p className="detail__empty">No projects yet.</p>
        )}
      </Reveal>
    </div>
  )
}
