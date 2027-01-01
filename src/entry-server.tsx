import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { App } from "@/App";
import { PROJECTS } from "@/data/projects";
import { SERVICES } from "@/data/services";
import { ACHIEVEMENTS, EXPERTISE, SITE, SOCIAL_LINKS } from "@/data/site";
import { BN_FAQS, BN_PAGE, BN_SERVICES } from "@/data/bangla";
import { getAllPosts } from "@/lib/blogMeta";
import { renderManagedHeadHtml } from "@/lib/head";
import { preloadAllPages } from "@/lib/pageRegistry";
import { getPrerenderPaths, getSitemapPaths } from "@/lib/routes";
import { getPageSeo } from "@/lib/seo";
import type { RouteManifestItem } from "@/types/content";

let preloadPromise: Promise<void[]> | null = null;

export async function render(
  url: string,
): Promise<{ html: string; head: string; status: number; lang: string }> {
  preloadPromise ??= preloadAllPages();
  await preloadPromise;

  const html = renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  );
  const seo = getPageSeo(url);

  return {
    html,
    head: renderManagedHeadHtml(seo),
    status: url === "/404" ? 404 : 200,
    lang: seo.lang === "bn-BD" ? "bn" : "en",
  };
}

export function getPrerenderManifest(): {
  paths: string[];
  sitemap: RouteManifestItem[];
  siteUrl: string;
} {
  return {
    paths: getPrerenderPaths(),
    sitemap: getSitemapPaths(),
    siteUrl: SITE.url,
  };
}

export function getRssItems() {
  return getAllPosts().map((post) => ({
    title: post.title,
    description: post.description,
    slug: post.slug,
    date: post.date,
    updated: post.updated,
    category: post.categorySlug,
    cover: post.cover,
    coverAlt: post.coverAlt,
  }));
}

export function getEntityData() {
  return {
    projects: PROJECTS.map((project) => ({
      title: project.title,
      slug: project.slug,
      summary: project.summary,
      externalUrl: project.externalUrl,
      image: project.ogImage ?? project.image.src,
      imageAlt: project.image.alt,
    })),
    services: SERVICES.map((service) => ({
      title: service.title,
      slug: service.slug,
      summary: service.summary,
    })),
    posts: getRssItems(),
    // Full machine-readable entity data for the AI-dedicated host.
    // Same facts as the human site, generated from the same source data.
    ai: {
      profile: {
        name: SITE.name,
        nameBn: SITE.nameBn,
        title: SITE.title,
        tagline: SITE.tagline,
        description: SITE.description,
        url: SITE.url,
        location: SITE.location,
        email: SITE.email.display,
        phone: SITE.phone.e164,
        company: SITE.company,
        languages: SITE.languages,
        achievements: ACHIEVEMENTS,
        expertise: EXPERTISE.map(({ title, body, href }) => ({ title, body, href })),
        profiles: SOCIAL_LINKS.map(({ label, href }) => ({ label, href })),
        bangla: { title: BN_PAGE.title, description: BN_PAGE.description, url: `${SITE.url}/bn` },
      },
      services: SERVICES.map((service) => ({
        slug: service.slug,
        title: service.title,
        summary: service.summary,
        description: service.description,
        url: `${SITE.url}/services/${service.slug}`,
        deliverables: service.deliverables,
        technologies: service.technologies,
        idealFor: service.idealFor,
        faqs: service.faqs,
      })),
      banglaServices: BN_SERVICES,
      projects: PROJECTS.map((project) => ({
        slug: project.slug,
        title: project.title,
        category: project.category,
        projectType: project.projectType,
        summary: project.summary,
        description: project.description,
        stack: project.stack,
        highlights: project.highlights,
        externalUrl: project.externalUrl,
        url: `${SITE.url}/projects/${project.slug}`,
      })),
      faqs: {
        en: SERVICES.flatMap((service) =>
          service.faqs.map((faq) => ({ ...faq, service: service.slug })),
        ),
        bn: BN_FAQS,
      },
    },
  };
}
