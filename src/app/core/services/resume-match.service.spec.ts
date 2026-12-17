import { ResumeSetup } from '../models/resume-setup.model';
import { ResumeMatchService } from './resume-match.service';

const SETUP: ResumeSetup = { jobId: 'j', mainSkills: ['Java', 'REST APIs'], goodSkills: ['Docker'], minYears: 2 };

describe('ResumeMatchService', () => {
  const service = new ResumeMatchService();

  it('gives full marks when everything is there', () => {
    expect(service.match('Java, RESTful services, Docker. 3+ years of experience', SETUP).score).toBe(10);
  });

  it('matches whole words only and shows what is missing', () => {
    const report = service.match('JavaScript developer, 1 year', SETUP);
    expect(report.mainMissing).toEqual(['Java', 'REST APIs']);
    expect(report.goodMissing).toEqual(['Docker']);
    expect(report.years).toBe(1);
    expect(report.score).toBe(0.8);
  });

  it('shares out the parts HR left empty', () => {
    const setup = { ...SETUP, goodSkills: [], minYears: 0 };
    expect(service.shares(setup)).toEqual([{ label: 'Main skills', percent: 100 }]);
    expect(service.match('Java', setup).score).toBe(5);
    expect(service.match('Java', { ...setup, mainSkills: [] }).score).toBe(0);
  });

  it('writes one sample that fits and one that does not', () => {
    expect(service.match(service.sampleFor(SETUP, 'A', 'Developer', true), SETUP).score).toBe(10);
    expect(service.match(service.sampleFor(SETUP, 'A', 'Developer', false), SETUP).score).toBeLessThan(3);
  });
});
