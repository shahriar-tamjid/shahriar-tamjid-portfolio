import Reveal from "@/components/Reveal";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";
import { fillTemplate } from "@shared/copy-defaults";

/** Simple timeline item component. */
function TimelineItem({
  title,
  subtitle,
  description,
}: {
  title: string;
  subtitle: string;
  description?: string;
}) {
  return (
    <div className="relative pl-8">
      {/* Dot */}
      <span className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-teal-400" />
      {/* Line */}
      <span className="absolute left-[5px] top-5 h-[calc(100%-0.5rem)] w-px bg-zinc-50/10" />
      <h3 className="font-semibold text-zinc-100">{title}</h3>
      <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
      {description && <p className="mt-3 text-sm leading-relaxed text-zinc-400">{description}</p>}
    </div>
  );
}

/**
 * CvPage
 * ------------------------------------------------------------
 * CV / Resume page. Keeps the original section structure.
 * Profile bio uses the owner-provided text from site settings.
 */
export default function CvPage() {
  const { settings, cv } = useBootstrapData();
  const copy = useCopy();

  const educationTemplate = copy("cv.education.template");
  const experienceTemplate = copy("cv.experience.template");
  const presentLabel = copy("cv.experience.present");

  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container max-w-4xl">
        <Reveal>
          <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("cv.eyebrow")}</p>
          <h1 className="headline-1">{copy("cv.heading")}</h1>
        </Reveal>

        {/* Profile */}
        <Reveal className="mt-12">
          <h2 className="headline-2">{copy("cv.profile.heading")}</h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-zinc-400">{settings.bio}</p>
        </Reveal>

        {/* Education */}
        <Reveal className="mt-14">
          <h2 className="headline-2">{copy("cv.education.heading")}</h2>
          <div className="mt-6 space-y-8">
            {cv.education.map((item) => (
              <TimelineItem
                key={item.id}
                title={item.title}
                subtitle={fillTemplate(educationTemplate, {
                  start: item.startYear,
                  end: item.endYear,
                  institution: item.institution,
                  location: item.location,
                })}
              />
            ))}
          </div>
        </Reveal>

        {/* Experience */}
        <Reveal className="mt-14">
          <h2 className="headline-2">{copy("cv.experience.heading")}</h2>
          <div className="mt-6 space-y-8">
            {cv.experience.map((item) => (
              <TimelineItem
                key={item.id}
                title={item.role}
                subtitle={fillTemplate(experienceTemplate, {
                  start: item.startYear,
                  end: item.endYear ?? presentLabel,
                  company: item.company,
                  location: item.location,
                })}
                description={item.description}
              />
            ))}
          </div>
        </Reveal>

        {/* Certifications */}
        <Reveal className="mt-14">
          <h2 className="headline-2">{copy("cv.certifications.heading")}</h2>
          <ul className="mt-6 grid gap-3 text-zinc-400">
            {cv.certifications.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                <a href={item.url} className="transition-colors hover:text-teal-300">{item.title}</a>
              </li>
            ))}
          </ul>
        </Reveal>

        {/* Skills */}
        <Reveal className="mt-14">
          <h2 className="headline-2">{copy("cv.skills.heading")}</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 text-zinc-400 md:grid-cols-3 lg:grid-cols-5">
            {cv.skills.map((skill) => (
              <li key={skill.id} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                {skill.name}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
