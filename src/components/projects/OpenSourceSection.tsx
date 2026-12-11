import { ArrowUpRight, GitBranch, Languages } from "lucide-react";
import { OPEN_SOURCE_EXTRAS, OPEN_SOURCE_PROJECTS } from "@/data/openSource";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

const accentClass = {
  sky: "bg-sky",
  butter: "bg-butter",
  apricot: "bg-apricot",
} as const;

type OpenSourceSectionProps = {
  className?: string;
  /** Heading level context: the Projects page already has an h1 above. */
  title?: string;
};

export function OpenSourceSection({ className, title = "Open-source work" }: OpenSourceSectionProps) {
  const [flagship, ...rest] = OPEN_SOURCE_PROJECTS;

  return (
    <section id="open-source" aria-labelledby="open-source-title" className={cn("scroll-mt-24", className)}>
      <SectionHeading
        id="open-source-title"
        title={title}
        description="Products I build in the open for hosts, agencies and WordPress sites. Free to use, read and improve."
        className="mb-10 md:mb-14"
      />

      <div className="grid gap-5 lg:grid-cols-12">
        {flagship ? (
          <article
            data-reveal
            className={cn(
              "lift-card relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border-[1.5px] border-ink p-6 md:p-9 lg:col-span-7",
              accentClass[flagship.accent],
            )}
          >
            <OpenSourceMeta project={flagship} />
            <h3 className="display mt-5 text-[clamp(2.3rem,4.4vw,3.6rem)]">{flagship.name}</h3>
            <p className="mt-2 text-sm font-semibold text-ink-soft">{flagship.kind}</p>
            <p className="mt-4 max-w-xl text-[1.02rem] leading-7 text-ink-soft">{flagship.summary}</p>
            <ul data-stagger className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {flagship.features.map((feature) => (
                <li
                  key={feature}
                  className="rounded-[var(--radius-soft)] border border-ink/15 bg-paper/60 px-4 py-3 text-sm leading-6"
                >
                  {feature}
                </li>
              ))}
            </ul>
            <StackChips stack={flagship.stack} />
            <RepoLink project={flagship} />
          </article>
        ) : null}

        <div className="grid gap-5 lg:col-span-5">
          {rest.map((project, index) => (
            <article
              key={project.slug}
              data-reveal
              style={{ ["--reveal-delay" as string]: 120 * (index + 1) }}
              className={cn(
                "lift-card flex flex-col rounded-[var(--radius-card)] border-[1.5px] border-ink p-6 md:p-7",
                accentClass[project.accent],
              )}
            >
              <OpenSourceMeta project={project} />
              <h3 className="display mt-4 text-[clamp(1.8rem,3vw,2.4rem)]">{project.name}</h3>
              <p className="mt-1 text-sm font-semibold text-ink-soft">{project.kind}</p>
              <p className="mt-3 text-[0.95rem] leading-7 text-ink-soft">{project.summary}</p>
              <StackChips stack={project.stack} />
              <RepoLink project={project} />
            </article>
          ))}
        </div>

        <div
          data-reveal
          className="flex flex-col gap-5 rounded-[var(--radius-card)] border border-line bg-paper-deep p-6 md:flex-row md:items-center md:p-8 lg:col-span-12"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-paper">
            <Languages size={20} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-[1.45rem] font-bold tracking-[-0.02em]">
              {OPEN_SOURCE_EXTRAS.title}
            </h3>
            <p className="mt-1 max-w-3xl text-[0.95rem] leading-7 text-muted">{OPEN_SOURCE_EXTRAS.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function OpenSourceMeta({ project }: { project: (typeof OPEN_SOURCE_PROJECTS)[number] }) {
  return (
    <p className="flex flex-wrap items-center gap-2">
      <span className="chip bg-paper/70">
        <GitBranch size={13} strokeWidth={1.8} aria-hidden="true" />
        Open source
      </span>
      {project.license ? <span className="chip bg-paper/40">{project.license}</span> : null}
      {project.status ? <span className="chip bg-paper/40">{project.status}</span> : null}
    </p>
  );
}

function StackChips({ stack }: { stack: string[] }) {
  return (
    <ul className="mt-6 flex flex-wrap gap-2" aria-label="Built with">
      {stack.map((item) => (
        <li key={item} className="chip bg-paper/50">
          {item}
        </li>
      ))}
    </ul>
  );
}

function RepoLink({ project }: { project: (typeof OPEN_SOURCE_PROJECTS)[number] }) {
  if (!project.repoUrl) return null;
  return (
    <a
      href={project.repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="link-underline mt-auto self-start pt-6 text-sm font-semibold"
    >
      View {project.name} on GitHub <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
    </a>
  );
}
