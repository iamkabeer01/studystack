// Each catalog entry has an independent course index and study history.
import questions from './content/questions.json' with {type:'json'};
import aiQuestions from './content/ai/questions.json' with {type:'json'};
import {siteUrl} from './paths.mjs';

export const catalog = [
  {slug:'system-design',title:'The System Design',chapters:questions,art:'network.svg',pdf:'the-system-design.pdf',
    description:'Practice sizing, scaling and designing distributed systems, from caches to payment platforms.'},
  {slug:'ai-engineering',title:'AI Engineering',chapters:aiQuestions,art:'inference.svg',pdf:'ai-engineering.pdf',
    description:'Build and evaluate LLM applications, from prompts and retrieval to production reliability.'}
];

export function courseInfo(course) {
  const {chapters,...info} = course;
  return {...info,total:chapters.flatMap(c=>c.items).length,sections:chapters.length};
}
export const directory = catalog.map(courseInfo);
const extension = process.env.NODE_ENV === 'development' ? '' : '.html';
export const courseUrl = course => siteUrl(`${course.slug}${extension}`);
export const lessonUrl = (course,id) => siteUrl(`${course.slug}/${id}${extension}`);
