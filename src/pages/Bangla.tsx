import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { SITE } from "@/data/site";
import { PROJECTS } from "@/data/projects";
import { OPEN_SOURCE_EXTRAS, OPEN_SOURCE_PROJECTS } from "@/data/openSource";
import { BN_FACTS, BN_FAQS, BN_PAGE, BN_SERVICES } from "@/data/bangla";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/ButtonLink";

const tones = ["bg-sky", "bg-butter", "bg-apricot", "bg-paper-deep"] as const;

const projectBn: Record<string, string> = {
  "hylic-sketch": "স্থাপত্য ও ইন্টেরিয়র ডিজাইন স্টুডিওর ওয়েবসাইট",
  "moushafi-hospital": "ময়মনসিংহের সার্জিক্যাল হাসপাতালের বাংলা ওয়েবসাইট",
  "madinatul-quran": "অনলাইন কুরআন শিক্ষা ও মাদ্রাসার ওয়েবসাইট",
  "wig-vend": "আন্তর্জাতিক পাইকারি ক্রেতাদের জন্য উইগ প্রস্তুতকারকের ওয়েবসাইট",
};

export function Bangla() {
  return (
    <div lang="bn">
      <div className="container-editorial pt-6">
        <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "বাংলা" }]} />
      </div>

      {/* Hero */}
      <header className="container-editorial relative grid gap-10 pb-14 pt-12 md:pb-20 md:pt-16 lg:grid-cols-12 lg:items-end">
        <span aria-hidden="true" className="float-blob -left-20 top-0 h-60 w-60 bg-butter" />
        <div className="relative lg:col-span-8">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted">
            <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
            ময়মনসিংহ, বাংলাদেশ
          </p>
          <h1 className="display mt-5 text-[clamp(2.3rem,5.6vw,4.6rem)]">
            <span className="hero-line">
              <span>{BN_PAGE.headline}</span>
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-soft">{BN_PAGE.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/contact">প্রজেক্ট নিয়ে কথা বলুন</ButtonLink>
            <ButtonLink href="/projects" variant="outline">
              কাজগুলো দেখুন
            </ButtonLink>
            <a
              href={SITE.phone.href}
              className="ml-1 inline-flex items-center gap-2 py-3 text-sm font-semibold text-muted transition-colors hover:text-ink"
            >
              <Phone size={15} strokeWidth={1.8} aria-hidden="true" />
              কল করুন {SITE.phone.display}
            </a>
          </div>
        </div>
        <figure className="relative lg:col-span-4">
          <img
            src={SITE.portrait.src}
            alt="শাইন আখন্দ, ময়মনসিংহের ওয়েব ডেভেলপার ও কেভ টেকনোলজিসের প্রতিষ্ঠাতা"
            width={SITE.portrait.width}
            height={SITE.portrait.height}
            fetchPriority="high"
            decoding="async"
            className="mx-auto aspect-square w-48 rounded-full border-[1.5px] border-ink bg-butter object-cover md:w-60 lg:ml-auto lg:mr-0"
          />
          <figcaption className="mt-3 text-center text-sm text-muted lg:text-right">
            শাইন আখন্দ · Shine Akhanda
          </figcaption>
        </figure>
      </header>

      {/* Quick facts */}
      <section className="container-editorial pb-16 md:pb-24" aria-labelledby="bn-facts">
        <h2 id="bn-facts" className="display text-[clamp(1.9rem,3.6vw,2.8rem)]" data-reveal>
          এক নজরে
        </h2>
        <dl data-stagger className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BN_FACTS.map(([term, value]) => (
            <div key={term} className="rounded-[var(--radius-soft)] border border-line bg-paper px-5 py-4">
              <dt className="text-sm font-semibold text-muted">{term}</dt>
              <dd className="mt-1 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Services */}
      <section className="bg-paper-deep py-16 md:py-24" aria-labelledby="bn-services">
        <div className="container-editorial">
          <div data-reveal className="max-w-3xl">
            <h2 id="bn-services" className="display text-[clamp(2rem,4.2vw,3.3rem)]">
              ময়মনসিংহ ও সারা বাংলাদেশের ব্যবসার জন্য যা করি
            </h2>
            <p className="mt-4 text-base text-muted">
              ওয়েবসাইট, মার্কেটিং আর সার্ভার একসাথে দেখলে কিছুই তিনটি আলাদা এজেন্সির মাঝে হারিয়ে যায় না।
            </p>
          </div>
          <div data-stagger className="mt-10 grid gap-4 md:grid-cols-2">
            {BN_SERVICES.map((service, index) => (
              <article
                key={service.title}
                className={`lift-card flex flex-col rounded-[var(--radius-card)] border-[1.5px] border-ink p-6 md:p-8 ${tones[index % tones.length]}`}
              >
                <h3 className="display text-[clamp(1.5rem,2.6vw,2rem)]">{service.title}</h3>
                <p className="mt-3 text-[0.98rem] text-ink-soft">{service.body}</p>
                <Link to={service.href} className="link-underline mt-auto self-start pt-5 text-sm font-semibold">
                  বিস্তারিত (ইংরেজিতে)
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Work */}
      <section className="container-editorial py-16 md:py-24" aria-labelledby="bn-work">
        <div data-reveal className="max-w-3xl">
          <h2 id="bn-work" className="display text-[clamp(2rem,4.2vw,3.3rem)]">
            ২১টি প্রতিষ্ঠান, ৬৩টির বেশি প্রজেক্ট
          </h2>
          <p className="mt-4 text-base text-muted">
            এর মধ্যে চারটি লাইভ ওয়েবসাইট, যেগুলো এখনই খুলে দেখতে পারেন:
          </p>
        </div>
        <ul data-stagger className="mt-10 grid gap-4 md:grid-cols-2">
          {PROJECTS.map((project) => (
            <li
              key={project.slug}
              className="lift-card flex flex-col rounded-[var(--radius-soft)] border border-line bg-paper p-5"
            >
              <p className="font-display text-xl font-bold" lang="en">
                {project.title}
              </p>
              <p className="mt-1 text-sm text-muted">{projectBn[project.slug] ?? project.category}</p>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
                <Link to={`/projects/${project.slug}`} className="link-underline">
                  কেস স্টাডি
                </Link>
                <a href={project.externalUrl} target="_blank" rel="noopener noreferrer" className="link-underline">
                  লাইভ সাইট <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Open source */}
      <section className="container-editorial pb-16 md:pb-24" aria-labelledby="bn-oss">
        <div
          data-reveal="scale"
          className="rounded-[var(--radius-card)] border-[1.5px] border-ink bg-sky p-7 md:p-12"
        >
          <h2 id="bn-oss" className="display text-[clamp(2rem,4.2vw,3.3rem)]">ওপেন-সোর্স কাজ</h2>
          <p className="mt-4 max-w-2xl text-base text-ink-soft">
            যে কেউ বিনামূল্যে ব্যবহার, পড়া ও উন্নত করতে পারেন, এমন কিছু প্রোডাক্ট প্রকাশ্যে তৈরি করছি।
          </p>
          <ul data-stagger className="mt-8 grid gap-4 lg:grid-cols-3">
            {OPEN_SOURCE_PROJECTS.map((project) => (
              <li key={project.slug} className="flex flex-col rounded-[var(--radius-soft)] border border-ink/15 bg-paper/70 p-5">
                <h3 className="font-display text-xl font-bold">{project.nameBn}</h3>
                <p className="mt-2 text-sm text-ink-soft">{project.summaryBn}</p>
                {project.repoUrl ? (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline mt-auto self-start pt-4 text-sm font-semibold"
                  >
                    GitHub-এ দেখুন <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-3xl text-sm text-ink-soft">
            <strong>{OPEN_SOURCE_EXTRAS.titleBn}:</strong> {OPEN_SOURCE_EXTRAS.bodyBn}
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-editorial pb-16 md:pb-24" aria-labelledby="bn-faq">
        <div className="grid gap-10 lg:grid-cols-12">
          <div data-reveal="left" className="lg:col-span-4">
            <h2 id="bn-faq" className="display text-[clamp(2rem,4.2vw,3.3rem)]">সাধারণ প্রশ্ন</h2>
            <p className="mt-4 text-base text-muted">
              ওয়েব ডেভেলপার খোঁজার সময় মানুষ যে প্রশ্নগুলো সবচেয়ে বেশি করেন।
            </p>
          </div>
          <div data-reveal className="lg:col-span-8">
            {BN_FAQS.map((faq, index) => (
              <details key={faq.question} className="group border-b border-line py-5" open={index === 0}>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-5 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  <h3>{faq.question}</h3>
                  <span
                    aria-hidden="true"
                    className="mt-1 text-xl leading-none transition-transform duration-300 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl text-[0.98rem] text-ink-soft">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="container-editorial pb-16 md:pb-24">
        <div
          data-reveal
          className="grid gap-8 rounded-[var(--radius-card)] border-[1.5px] border-ink bg-apricot p-7 md:grid-cols-12 md:items-center md:p-12"
        >
          <div className="md:col-span-7">
            <h2 className="display text-[clamp(2rem,4.2vw,3.3rem)]">আপনার ওয়েবসাইট নিয়ে কথা বলি?</h2>
            <p className="mt-4 text-base text-ink-soft">
              সাধারণত এক দিনের মধ্যে উত্তর দিই, বাংলা বা ইংরেজি, যেটা আপনার সুবিধা।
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
