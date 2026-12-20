import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { buildSeedStatements } from "../scripts/seed-sql";
import {
  seedBlogPosts,
  seedCvCertifications,
  seedCvEducation,
  seedCvExperience,
  seedCvSkills,
  seedNavItems,
  seedPageCopy,
  seedProjects,
  seedServices,
  seedSocials,
  seedStoreItems,
  seedTechLogos,
} from "../scripts/seed-data";

async function count(table: string): Promise<number> {
  const row = await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>();
  return row?.n ?? 0;
}

describe("seed", () => {
  it("row counts match the source content", async () => {
    expect(await count("site_settings")).toBe(1);
    expect(await count("socials")).toBe(seedSocials.length);
    expect(await count("nav_items")).toBe(seedNavItems.length);
    expect(await count("page_copy")).toBe(Object.keys(seedPageCopy).length);
    expect(await count("tech_logos")).toBe(seedTechLogos.length);
    expect(await count("projects")).toBe(seedProjects.length);
    expect(await count("services")).toBe(seedServices.length);
    expect(await count("store_items")).toBe(seedStoreItems.length);
    expect(await count("blog_posts")).toBe(seedBlogPosts.length);
    expect(await count("cv_education")).toBe(seedCvEducation.length);
    expect(await count("cv_experience")).toBe(seedCvExperience.length);
    expect(await count("cv_certifications")).toBe(seedCvCertifications.length);
    expect(await count("cv_skills")).toBe(seedCvSkills.length);
  });

  it("is idempotent when run again", async () => {
    for (const statement of buildSeedStatements()) {
      await env.DB.prepare(statement).run();
    }
    expect(await count("projects")).toBe(seedProjects.length);
    expect(await count("page_copy")).toBe(Object.keys(seedPageCopy).length);
    expect(await count("cv_skills")).toBe(seedCvSkills.length);
  });

  it("stores the original content values exactly", async () => {
    const row = await env.DB.prepare(`SELECT value FROM page_copy WHERE key = 'home.projects.heading'`).first<{
      value: string;
    }>();
    expect(row?.value).toBe("Featured projects");

    const project = await env.DB.prepare(`SELECT details, stack, live_url FROM projects WHERE slug = 'demo-project-1'`).first<{
      details: string;
      stack: string;
      live_url: string;
    }>();
    expect(JSON.parse(project!.details)).toEqual(seedProjects[0].details);
    expect(JSON.parse(project!.stack)).toEqual(seedProjects[0].stack);
    expect(project!.live_url).toBe("#");
  });
});
