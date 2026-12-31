import type { Metadata } from "next";
import { PageSection } from "@/components/page-section";
import { buttonVariants } from "@/components/ui/button";
import { privacy } from "@/content/privacy";
import { site } from "@/content/site";

export const metadata: Metadata = { title: privacy.title, description: privacy.description };

export default function PrivacyPage() {
  return (
    <PageSection>
      <article className="max-w-170 leading-relaxed">
        <h1 className="font-bold text-[2rem] md:text-[2.5rem]">{privacy.title}</h1>
        <p className="mt-4 text-lg">{privacy.intro}</p>
        <p className="mt-3 text-sm text-text-muted">{privacy.updated}</p>
        {privacy.sections.map((section) => (
          <section key={section.title} className="mt-9">
            <h2 className="font-bold text-xl">{section.title}</h2>
            {"items" in section && (
              <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-accent">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {"paragraphs" in section &&
              section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3">
                  {paragraph}
                </p>
              ))}
          </section>
        ))}
        <section className="mt-9">
          <h2 className="font-bold text-xl">{privacy.contact.title}</h2>
          <p className="mt-3 mb-5">{privacy.contact.text}</p>
          <a
            href={site.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants.secondary}
          >
            {privacy.contact.action}
          </a>
        </section>
      </article>
    </PageSection>
  );
}
