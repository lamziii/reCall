import { PixelPool } from '@/views/public/pixel/pixel-pool'
import { SectionShell } from '../section-shell'
import { Reveal } from '../reveal'
import { SearchDemo } from '../visuals/search-demo'

export function SearchSection() {
  return (
    <SectionShell
      id="search"
      align="center"
      title="Ask your organization anything."
      description="Plain-language questions, answered from every meeting you've ever had."
    >
      <div className="relative isolate mx-auto max-w-2xl">
        {/* The light pools under the results, spilling out below and to the sides. */}
        <PixelPool span={1.35} strength={1} className="absolute -inset-x-40 -bottom-28 top-[38%] -z-10 h-[calc(62%+7rem)] w-[calc(100%+20rem)] max-sm:hidden" />
        <Reveal>
          <SearchDemo />
        </Reveal>
      </div>
    </SectionShell>
  )
}
