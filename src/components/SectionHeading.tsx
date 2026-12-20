type SectionHeadingProps = {
  eyebrow: string
  title: string
  description?: string
  align?: 'right' | 'center'
  light?: boolean
}

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'right',
  light = false,
}: SectionHeadingProps) {
  return (
    <div className={`section-heading align-${align} ${light ? 'heading-light' : ''}`}>
      <span className="eyebrow">
        <span className="eyebrow-dot" />
        {eyebrow}
      </span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  )
}
