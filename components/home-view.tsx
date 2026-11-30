"use client";

import Link from "next/link";
import { ArtworkImage } from "@/components/artwork-image";
import { Plate } from "@/components/plate";
import type { CmsImage } from "@/lib/cms";
import type { PlateSpec } from "@/lib/content";

export type HomeModel = {
  name: string;
  image: CmsImage | null;
  homeText: string;
  standIn: { slug: string; title: string; logline: string; frame: PlateSpec } | null;
  about: string;
  featured: { slug: string; title: string; logline: string }[];
};

const textLink =
  "inline-flex min-h-11 items-center font-body text-lg leading-none text-ink underline decoration-2 underline-offset-8 transition-colors duration-300 hover:text-rose";

export function HomeView({ home }: { home: HomeModel }) {
  const featured = home.featured ?? [];
  return (
    <section className="mx-auto w-full max-w-4xl px-4 pb-8">
      {home.image ? (
        <div data-flow="plate" className="overflow-hidden border-2 border-ink">
          <ArtworkImage image={home.image} sizes="(min-width: 56rem) 56rem, 100vw" priority className="w-full" />
        </div>
      ) : home.standIn ? (
        <Link
          href={`/projects/${home.standIn.slug}`}
          aria-label={`${home.standIn.title}. ${home.standIn.logline}`}
          data-flow="plate"
          className="group block"
        >
          <div className="border-2 border-ink p-1.5 transition-colors duration-500 group-hover:border-rose">
            <div className="overflow-hidden border-2 border-ink transition-colors duration-500 group-hover:border-rose">
              <Plate
                spec={home.standIn.frame}
                className="aspect-[16/10] w-full origin-center transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </div>
          </div>
        </Link>
      ) : null}
      {home.homeText ? (
        <p data-flow="copy" className="mt-6 font-body text-base leading-relaxed sm:text-lg">
          {home.homeText}
        </p>
      ) : null}
      {home.about ? (
        <div className="mt-16 max-w-prose">
          <h2 data-flow="copy" className="pb-1 font-display text-3xl leading-[1.1] md:text-4xl">
            {`About ${home.name}`}
          </h2>
          <p data-flow="copy" className="mt-4 font-body text-base leading-relaxed sm:text-lg">
            {home.about}
          </p>
          <Link href="/about" className={`mt-4 ${textLink}`}>
            {`More about ${home.name}`}
          </Link>
        </div>
      ) : null}
      {featured.length > 0 ? (
        <div className="mt-16">
          <h2 data-flow="copy" className="pb-1 font-display text-3xl leading-[1.1] md:text-4xl">
            Selected projects
          </h2>
          <ul className="mt-6 flex flex-col gap-8">
            {featured.map((project) => (
              <li key={project.slug}>
                <Link href={`/projects/${project.slug}`} className="group block">
                  <h3 data-flow="copy" className="pb-1 font-display text-2xl leading-[1.1] transition-colors duration-500 group-hover:text-rose md:text-3xl">
                    {project.title}
                  </h3>
                  {project.logline ? (
                    <p data-flow="copy" className="mt-2 border-b-2 border-rose pb-2 font-body text-base leading-relaxed italic sm:text-lg">
                      {project.logline}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/projects" className={`mt-6 ${textLink}`}>
            All projects
          </Link>
        </div>
      ) : null}
    </section>
  );
}
