import type {PageConfig,SectionId} from './sitePageConfig';
const priorities:readonly SectionId[]=['dining','profiles','brands','paths'];
/** Preserve CMS enable flags, titles, and order within the secondary experiences. */
export function homeDiscoverySections(sections:PageConfig['sections']){
 const primary=priorities.flatMap(id=>sections.filter(section=>section.id===id&&section.enabled));
 const secondary=sections.filter(section=>section.enabled&&!priorities.includes(section.id));
 return {primary,secondary};
}
