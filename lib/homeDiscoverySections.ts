import {pageDefaults,type PageConfig,type SectionId} from './sitePageConfig';
const priorities:readonly SectionId[]=['dining','profiles','brands','paths'];
/** Preserve CMS enable flags, titles, and order within the secondary experiences. */
export function homeDiscoverySections(sections:PageConfig['sections']){
 const primary=priorities.flatMap(id=>sections.filter(section=>section.id===id&&section.enabled));
 const secondary=sections.filter(section=>section.enabled&&!priorities.includes(section.id));
 return {primary,secondary};
}

/** Only migrate the exact retired stock hero copy; leave edited CMS headlines,
 * SEO fields, all sections and their visibility settings untouched. */
export function refreshLegacyHomeCopy(config:PageConfig):PageConfig {
 if(config.title!=='What are you craving today?'||config.description!=='Find places to eat, browse menus and contact local food businesses across Sri Lanka.')return config;
 return {...config,title:pageDefaults.home.title,description:pageDefaults.home.description};
}
