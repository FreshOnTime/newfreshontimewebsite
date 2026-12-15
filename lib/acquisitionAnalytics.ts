export type AcquisitionEvent =
  | 'trail_complete'
  | 'passport_return'
  | 'pick_saved'
  | 'passport_sync'
  | 'passport_stamp'
  | 'trail_open'
  | 'pick_open'
  | 'map_directions'
  | 'food_tip'
  | 'alerts_refresh'
  | 'collection_vote'
  | 'discovery_search'
  | 'listing_search'
  | 'listing_claim_start'
  | 'business_invite_copied'
  | 'business_guide_start'
  | 'business_setup_category'
  | 'business_setup_continue'
  | 'business_application_preview'
  | 'business_application_submitted'
  | 'menu_import_preview'
  | 'menu_import_completed'
  | 'whatsapp_contact_click';
/** Use the existing site analytics integration only; never transmit names, contact data, search text or menu contents. */
export function trackAcquisition(event: AcquisitionEvent) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  try {
    if (event === 'collection_vote')
      window.gtag('event', 'freshpick_' + event, {
        page_location: window.location.origin + '/collections/shared',
        page_title: 'Shared collection',
      });
    else window.gtag('event', 'freshpick_' + event);
  } catch {
    /* Analytics cannot block a user journey. */
  }
}
