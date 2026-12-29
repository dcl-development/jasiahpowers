import Image from 'next/image'

const SOCIAL = [
  ['instagram', 'Instagram'],
  ['twitter', 'Twitter'],
  ['youtube', 'YouTube'],
  ['tiktok', 'TikTok'],
]

export default function Footer({ social }) {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer">
      <div className="site-footer__primary">
        <ul>
          {SOCIAL.filter(([key]) => social?.[key]).map(([key, label]) => (
            <li key={key}>
              <a
                className="motion-link"
                href={social[key]}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <p>© Jasiah Powers {year}</p>
      </div>
      <a
        className="footer-mark"
        href="https://dcldev.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Site by DCL Dev"
      >
        <Image src="/by-dcldev.png" alt="" width={70} height={50} />
      </a>
    </footer>
  )
}
