import { Fragment } from 'react'

// Ends before punctuation that belongs to the sentence.
const ADDRESS = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]}'])/g

/** Text as it was typed, with web addresses as links. */
export function LinkedText({ text }: { text: string }) {
  return (
    <div className="[overflow-wrap:anywhere] whitespace-pre-wrap">
      {text.split(ADDRESS).map((part, i) => i % 2
        ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-accent underline">{part}</a>
        : <Fragment key={i}>{part}</Fragment>)}
    </div>
  )
}
