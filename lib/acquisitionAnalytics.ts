export type AcquisitionEvent='discovery_search'|'business_setup_category'|'business_setup_continue'|'business_application_preview'|'business_application_submitted'|'menu_import_preview'|'menu_import_completed'|'whatsapp_contact_click';
/** Use the existing site analytics integration only; never transmit names, contact data, search text or menu contents. */
export function trackAcquisition(event:AcquisitionEvent){
 if(typeof window==='undefined'||typeof window.gtag!=='function')return;
 try{window.gtag('event','freshpick_'+event);}catch{/* Analytics cannot block a user journey. */}
}
