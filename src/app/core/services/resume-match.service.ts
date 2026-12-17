import { Injectable } from '@angular/core';
import { ResumeReport } from '../models/resume-report.model';
import { ResumeSetup } from '../models/resume-setup.model';

const WEIGHTS = { main: 70, good: 15, years: 15 };
const MAX_YEARS = 50;
const YEARS = /(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/gi;

/** Other ways people write the same skill. */
const ALIASES: Record<string, string[]> = {
  'REST APIs': ['rest api', 'restful'],
  'HTML & CSS': ['html and css', 'html5 css3', 'html5 and css3'],
  PostgreSQL: ['postgres'],
  'Spring Boot': ['springboot'],
  'Power BI': ['powerbi'],
};

/** Compares the words in a resume with the skills and years HR chose. The real product can use an AI model here. */
@Injectable({ providedIn: 'root' })
export class ResumeMatchService {
  match(text: string, setup: ResumeSetup): ResumeReport {
    const words = this.toWords(text);
    const has = (skill: string): boolean => [skill, ...(ALIASES[skill] ?? [])].some((name) => words.includes(this.toWords(name)));
    const years = this.findYears(text);
    const mainFound = setup.mainSkills.filter(has);
    const goodFound = setup.goodSkills.filter(has);
    const earned =
      WEIGHTS.main * this.part(mainFound.length, setup.mainSkills.length) +
      WEIGHTS.good * this.part(goodFound.length, setup.goodSkills.length) +
      WEIGHTS.years * this.part(years ?? 0, setup.minYears);
    const total = this.total(setup);
    return {
      text,
      score: total ? Math.round((earned / total) * 100) / 10 : 0,
      mainFound,
      mainMissing: setup.mainSkills.filter((skill) => !mainFound.includes(skill)),
      goodFound,
      goodMissing: setup.goodSkills.filter((skill) => !goodFound.includes(skill)),
      years,
      minYears: setup.minYears,
    };
  }

  /** How much each part counts. Parts HR left empty are shared out between the others. */
  shares(setup: ResumeSetup): { label: string; percent: number }[] {
    const total = this.total(setup);
    const parts = [
      { label: 'Main skills', weight: setup.mainSkills.length ? WEIGHTS.main : 0 },
      { label: 'Good to have', weight: setup.goodSkills.length ? WEIGHTS.good : 0 },
      { label: 'Experience', weight: setup.minYears ? WEIGHTS.years : 0 },
    ];
    return parts.filter(({ weight }) => weight).map(({ label, weight }) => ({ label, percent: Math.round((weight / total) * 100) }));
  }

  sampleText(name: string, role: string, skills: string[], years: number): string {
    return [
      name, role, '',
      'SUMMARY', years ? `${years} ${years === 1 ? 'year' : 'years'} of experience. I like clear code and small, tested releases.` : 'Recent graduate, looking for a first job.', '',
      'SKILLS', skills.join(', ') || 'Teamwork, planning', '',
      'WORK', `${role}. Built and looked after features in a team of five, from first idea to release.`,
    ].join('\n');
  }

  /** A resume that fits, or one that stays far below any sensible pass mark. */
  sampleFor(setup: ResumeSetup, name: string, role: string, fits: boolean): string {
    const { mainSkills, goodSkills, minYears } = setup;
    return fits
      ? this.sampleText(name, role, [...mainSkills, ...goodSkills], minYears + 1)
      : this.sampleText(name, 'Office Assistant', mainSkills.slice(0, Math.floor(mainSkills.length / 4)), Math.floor(minYears / 2));
  }

  private total(setup: ResumeSetup): number {
    return (setup.mainSkills.length ? WEIGHTS.main : 0) + (setup.goodSkills.length ? WEIGHTS.good : 0) + (setup.minYears ? WEIGHTS.years : 0);
  }

  private part(found: number, wanted: number): number {
    return wanted ? Math.min(found / wanted, 1) : 0;
  }

  private findYears(text: string): number | null {
    const found = [...text.matchAll(YEARS)].map((match) => Number(match[1])).filter((years) => years <= MAX_YEARS);
    return found.length ? Math.max(...found) : null;
  }

  /** Whole words only, so "Java" is not found inside "JavaScript". */
  private toWords(text: string): string {
    return ` ${text.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim()} `;
  }
}
