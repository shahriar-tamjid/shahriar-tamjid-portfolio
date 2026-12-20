import Reveal from "../components/Reveal";
import { site } from "../data/site";

/**
 * CV page data (placeholder content preserved from original structure).
 */
const education = [
  { title: "B.Sc. in Computer Science and Engineering", subtitle: "2019 to 2023 at Notre Dame University Bangladesh, Dhaka, Bangladesh" },
  { title: "Higher Secondary Certificate (HSC)", subtitle: "2017 to 2019 at Notre Dame College, Dhaka, Bangladesh" },
  { title: "Secondary School Certificate (SSC)", subtitle: "2007 to 2017 at St. Gregory's High School & College, Dhaka, Bangladesh" },
];

const experience = [
  {
    title: "Software Engineer II",
    subtitle: "From 2025 to Present at Pridesys IT Ltd., Dhaka, Bangladesh",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
  {
    title: "Software Engineer I",
    subtitle: "From 2023 to 2025 at Pridesys IT Ltd., Dhaka, Bangladesh",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
];

const certifications = ["Certification Name (with link)", "Certification Name (with link)"];
// const skills = Array.from({ length: 15 }, () => "Skill Name");
const skills = ["AWS", "Python", "PostgreSQL", "React (TypeScript)", "Laravel (Rust)", "Git", "Docker", "Kubernetes", "Terraform", "Redis", "Apache Spark", "Apache Airflow", "Apache Kafka", "dbt", "Rust"];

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
 * Profile bio uses the owner-provided text.
 */
export default function CvPage() {
  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container max-w-4xl">
        <Reveal>
          <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">Resume</p>
          <h1 className="headline-1">Curriculum Vitae</h1>
        </Reveal>

        {/* Profile */}
        <Reveal className="mt-12">
          <h2 className="headline-2">Profile</h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-zinc-400">{site.bio}</p>
        </Reveal>

        {/* Education */}
        <Reveal className="mt-14">
          <h2 className="headline-2">Education</h2>
          <div className="mt-6 space-y-8">
            {education.map((item, i) => (
              <TimelineItem key={`${item.title}-${i}`} {...item} />
            ))}
          </div>
        </Reveal>

        {/* Experience */}
        <Reveal className="mt-14">
          <h2 className="headline-2">Experience</h2>
          <div className="mt-6 space-y-8">
            {experience.map((item, i) => (
              <TimelineItem key={`${item.title}-${i}`} {...item} />
            ))}
          </div>
        </Reveal>

        {/* Certifications */}
        <Reveal className="mt-14">
          <h2 className="headline-2">Certifications</h2>
          <ul className="mt-6 grid gap-3 text-zinc-400">
            {certifications.map((item, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                <a href="#" className="transition-colors hover:text-teal-300">{item}</a>
              </li>
            ))}
          </ul>
        </Reveal>

        {/* Skills */}
        <Reveal className="mt-14">
          <h2 className="headline-2">Skills</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 text-zinc-400 md:grid-cols-3 lg:grid-cols-5">
            {skills.map((skill, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                {skill}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
