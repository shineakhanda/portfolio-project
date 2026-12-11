import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { SITE } from "@/data/site";
import { PROJECTS } from "@/data/projects";
import { OPEN_SOURCE_EXTRAS, OPEN_SOURCE_PROJECTS } from "@/data/openSource";
import {
  BN_FACTS,
  BN_FAQS,
  BN_NUMBERS,
  BN_OPEN_SOURCE_INTRO,
  BN_PAGE,
  BN_PROJECT_NOTES,
  BN_SERVICES,
  BN_STEPS,
} from "@/data/bangla";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ScrollText } from "@/components/motion/ScrollText";

const toBn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

const accent = { sky: "bg-sky", butter: "bg-butter", apricot: "bg-apricot" } as const;

/*
  Layout notes: this page is deliberately not the English homepage translated.
  Bangla reads best with generous line height and shorter measures, so text
  columns stay narrow, numbers are written in Bangla digits and the sections
  alternate between a single reading column and a wide list rather than
  repeating the same card grid.
*/
export function Bangla() {
  return (
    <div lang="bn">
      <div className="container-editorial pt-6">
        <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "বাংলা" }]} />
      </div>

      {/* Opening */}
      <header className="container-editorial grid gap-12 pb-16 pt-10 md:pb-24 md:pt-16 lg:grid-cols-12 lg:items-center">
        <div data-scroll-fade className="lg:col-span-8">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted">
            <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
            {BN_PAGE.eyebrow}
          </p>
          <h1 className="display mt-5 text-[clamp(2.6rem,6.4vw,5.4rem)]">
            {BN_PAGE.headline.map((line) => (
              <span key={line} className="hero-line">
                <span>{line}</span>
              </span>
            ))}
          </h1>
          <p className="mt-7 max-w-[34rem] text-[1.12rem] text-ink-soft">{BN_PAGE.lead}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <ButtonLink href="/contact">আপনার সাইট নিয়ে কথা বলুন</ButtonLink>
            <a
              href={SITE.phone.href}
              className="inline-flex items-center gap-2 px-2 py-3 text-sm font-semibold text-muted transition-colors hover:text-ink"
            >
              <Phone size={15} strokeWidth={1.8} aria-hidden="true" />
              {SITE.phone.display}
            </a>
          </div>
        </div>

        <figure className="lg:col-span-4">
          <div data-parallax="0.14" className="img-wipe relative mx-auto w-56 rounded-full md:w-64 lg:ml-auto lg:mr-0">
            <img
              src={SITE.portrait.src}
              alt="শাইন আখন্দ, ময়মনসিংহের ওয়েব ডেভেলপার"
              width={SITE.portrait.width}
              height={SITE.portrait.height}
              fetchPriority="high"
              decoding="async"
              className="aspect-square w-full rounded-full border-[1.5px] border-ink bg-butter object-cover"
            />
            <figcaption className="mt-3 text-sm text-muted">
              শাইন আখন্দ, <span lang="en">{BN_PAGE.note}</span>
            </figcaption>
          </div>
        </figure>
      </header>

      {/* Words that slide sideways as the page scrolls */}
      <section className="overflow-hidden pb-6 md:pb-10" aria-hidden="true">
        <ScrollText
          direction={1}
          items={[
            { text: "ওয়েবসাইট বানাই", lang: "bn" },
            { text: "গুগলে খুঁজে পাওয়া", lang: "bn", muted: true },
          ]}
        />
        <ScrollText
          direction={-1}
          speed={1.15}
          items={[
            { text: "সার্ভার চালু রাখি", lang: "bn" },
            { text: "ওপেন-সোর্স", lang: "bn", muted: true },
          ]}
        />
      </section>

      {/* Numbers */}
      <section className="border-y border-ink bg-paper-light" aria-label="কাজের হিসাব">
        <dl className="container-editorial grid grid-cols-3 divide-x divide-line">
          {BN_NUMBERS.map((item) => (
            <div key={item.label} className="flex flex-col-reverse justify-end px-3 py-7 first:pl-0 md:px-8 md:py-10">
              <dt className="mt-2 text-[0.82rem] font-semibold leading-5 text-muted md:text-base">
                {item.label}
              </dt>
              <dd data-count className="display text-[clamp(2rem,6vw,4.4rem)] tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* What I do: a numbered list, not another card grid */}
      <section className="container-editorial py-16 md:py-24" aria-labelledby="bn-services">
        <div className="grid gap-10 lg:grid-cols-12">
          <div data-reveal className="lg:col-span-4">
            <h2 id="bn-services" className="display text-[clamp(2rem,4vw,3.2rem)]">
              যা যা করি
            </h2>
            <p className="mt-4 max-w-xs text-base text-muted">
              ওয়েবসাইট, গুগলে খুঁজে পাওয়া আর সার্ভার, তিনটাই একজনের হাতে থাকলে কথা কম বলতে হয়।
            </p>
          </div>
          <ol data-stagger className="lg:col-span-8">
            {BN_SERVICES.map((service, index) => (
              <li key={service.title} className="grid gap-x-6 gap-y-2 border-t border-ink py-7 sm:grid-cols-[4rem_1fr]">
                <span className="display text-3xl text-muted" aria-hidden="true">
                  {toBn(index + 1)}
                </span>
                <div>
                  <h3 className="display text-[1.55rem]">{service.title}</h3>
                  <p className="mt-2 max-w-xl text-[1.02rem] text-ink-soft">{service.body}</p>
                  <Link to={service.href} className="link-underline mt-3 inline-block text-sm font-semibold">
                    ইংরেজিতে বিস্তারিত
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Work */}
      <section className="bg-butter py-16 md:py-24" aria-labelledby="bn-work">
        <div className="container-editorial">
          <h2 id="bn-work" data-reveal className="display max-w-3xl text-[clamp(2rem,4vw,3.2rem)]">
            চারটা সাইট, যেগুলো এখনই খুলে দেখা যায়
          </h2>
          <ul data-stagger className="mt-10 border-b border-ink">
            {PROJECTS.map((project) => (
              <li
                key={project.slug}
                className="grid items-baseline gap-2 border-t border-ink py-6 md:grid-cols-12 md:gap-6"
              >
                <p className="display text-[1.6rem] md:col-span-4" lang="en">
                  {project.title}
                </p>
                <p className="text-ink-soft md:col-span-5">{BN_PROJECT_NOTES[project.slug] ?? project.category}</p>
                <p className="flex gap-5 text-sm font-semibold md:col-span-3 md:justify-end">
                  <Link to={`/projects/${project.slug}`} className="link-underline">
                    কেস স্টাডি
                  </Link>
                  <a href={project.externalUrl} target="_blank" rel="noopener noreferrer" className="link-underline">
                    সাইট দেখুন <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How a project runs */}
      <section className="container-editorial py-16 md:py-24" aria-labelledby="bn-steps">
        <h2 id="bn-steps" data-reveal className="display max-w-2xl text-[clamp(2rem,4vw,3.2rem)]">
          কাজ কীভাবে চলে
        </h2>
        <ol data-stagger className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {BN_STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="display block text-5xl text-line" aria-hidden="true">
                {toBn(index + 1)}
              </span>
              <h3 className="display mt-3 text-[1.35rem]">{step.title}</h3>
              <p className="mt-2 text-[0.98rem] text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Open source */}
      <section className="bg-ink py-16 text-paper md:py-24" aria-labelledby="bn-oss">
        <div className="container-editorial grid gap-10 lg:grid-cols-12">
          <div data-reveal className="lg:col-span-4">
            <h2 id="bn-oss" className="display text-[clamp(2rem,4vw,3.2rem)]">
              ওপেন-সোর্স কাজ
            </h2>
            <p className="mt-4 max-w-xs text-base text-paper/70">{BN_OPEN_SOURCE_INTRO}</p>
          </div>
          <ul data-stagger className="lg:col-span-8">
            {OPEN_SOURCE_PROJECTS.map((project) => (
              <li key={project.slug} className="border-t border-paper/25 py-7 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`h-3 w-3 rounded-full ${accent[project.accent]}`}
                  />
                  <h3 className="display text-[1.55rem]">{project.nameBn}</h3>
                </div>
                <p className="mt-2 max-w-xl text-[1.02rem] text-paper/80">{project.summaryBn}</p>
                {project.repoUrl ? (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline decoration-butter-strong decoration-2 underline-offset-4"
                  >
                    GitHub-এ দেখুন <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
                  </a>
                ) : null}
              </li>
            ))}
            <li className="border-t border-paper/25 pt-7">
              <h3 className="display text-[1.3rem]">{OPEN_SOURCE_EXTRAS.titleBn}</h3>
              <p className="mt-2 max-w-xl text-[1.02rem] text-paper/80">{OPEN_SOURCE_EXTRAS.bodyBn}</p>
            </li>
          </ul>
        </div>
      </section>

      {/* Facts + FAQ */}
      <section className="container-editorial py-16 md:py-24" aria-labelledby="bn-faq">
        <div className="grid gap-12 lg:grid-cols-12">
          <aside data-reveal="left" className="lg:col-span-4">
            <h2 className="display text-[1.6rem]">এক নজরে</h2>
            <dl className="mt-5 divide-y divide-line border-y border-line">
              {BN_FACTS.map(([term, value]) => (
                <div key={term} className="grid grid-cols-[5.5rem_1fr] gap-3 py-3 text-[0.95rem]">
                  <dt className="text-muted">{term}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </aside>
          <div data-reveal className="lg:col-span-8">
            <h2 id="bn-faq" className="display text-[clamp(2rem,4vw,3.2rem)]">
              যা সবাই জানতে চান
            </h2>
            <div className="mt-6">
              {BN_FAQS.map((faq, index) => (
                <details key={faq.question} className="group border-b border-line py-5" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-5 text-[1.08rem] font-semibold [&::-webkit-details-marker]:hidden">
                    <h3>{faq.question}</h3>
                    <span
                      aria-hidden="true"
                      className="mt-1 text-xl leading-none transition-transform duration-300 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl text-[1.02rem] text-ink-soft">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="container-editorial pb-16 md:pb-24">
        <div
          data-scroll-scale
          className="grid gap-8 rounded-[var(--radius-card)] border-[1.5px] border-ink bg-apricot p-7 md:grid-cols-12 md:items-center md:p-12"
        >
          <div className="md:col-span-7">
            <h2 className="display text-[clamp(2rem,4vw,3.2rem)]">আপনার সাইটটা নিয়ে কথা বলি?</h2>
            <p className="mt-4 text-[1.05rem] text-ink-soft">
              ফোন বা মেইলে জানান কী লাগবে। সাধারণত এক দিনের মধ্যে উত্তর দিই, বাংলায় বা ইংরেজিতে।
            </p>
          </div>
          <div className="flex flex-col gap-3 md:col-span-5 md:items-end">
            <a href={SITE.phone.href} className="button-primary">
              <Phone size={16} strokeWidth={1.8} aria-hidden="true" />
              {SITE.phone.display}
            </a>
            <a href={SITE.email.href} className="button-outline bg-paper/60">
              <Mail size={16} strokeWidth={1.8} aria-hidden="true" />
              {SITE.email.display}
            </a>
          </div>
        </div>
        <p className="mt-8 text-sm text-muted">
          <Link to="/" className="link-underline" lang="en" hrefLang="en">
            Read this site in English
          </Link>
        </p>
      </section>
    </div>
  );
}
