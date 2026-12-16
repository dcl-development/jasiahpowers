export default function BookSculpture({ className = '', back = false, children }) {
  const decorativeOnly = children == null

  return (
    <span
      className={`book-idle${className ? ` ${className}` : ''}`}
      aria-hidden={decorativeOnly ? 'true' : undefined}
    >
      <span className={back ? 'book-solid book-solid--back' : 'book-solid'}>
        <span className="book-front" />
        <span className="book-back" />
        <span className="book-spine" />
        <span className="book-pages" />
        <span className="book-top" />
        <span className="book-bottom" />
      </span>
      {children}
    </span>
  )
}