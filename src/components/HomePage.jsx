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
      <HomeIntro title={title} />
      <h1 className="visually-hidden">{title}</h1>
      {message ? (
        <Reveal>
          <p className="welcome">{message}</p>
        </Reveal>
      ) : null}
      <Reveal as="section" className="reel-section" delay={1}>
        <h2 className="visually-hidden">Featured work</h2>
        {projects?.length ? (
          <FeaturedReel projects={projects} />
        ) : (
          <p className="detail__empty">No projects yet.</p>
        )}
      </Reveal>
      <Reveal as="section" className="home-video" delay={2}>
        <h2 className="visually-hidden">Video</h2>
        <div className="home-video-float">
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
      </Reveal>
    </div>
  )
}
