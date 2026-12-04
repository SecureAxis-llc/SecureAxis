/*
 * SecureAxis landing pages: settings. Edit this file only; no rebuild needed.
 *
 * gtmId        Google Tag Manager container, e.g. "GTM-ABC1234". If set, GA4 and Google Ads
 *              tags are configured inside GTM, keyed on the dataLayer events below.
 * ga4Id        GA4 measurement ID ("G-XXXXXXX"). Only used if gtmId is empty (direct gtag).
 * adsId        Google Ads account ("AW-123456789"). Only used if gtmId is empty.
 * adsLeadLabel Conversion label for "Lead form submitted" ("AbCdEfGh123"). Only used if gtmId is empty.
 * calendlyUrl  Your Calendly event link, e.g. "https://calendly.com/secureaxis/consultation".
 *              Leave empty to hide the booking block on the thank-you page.
 * leadApi      The lead endpoint of the SecureAxis AWS API.
 *
 * dataLayer events pushed: cta_click, form_start, generate_lead (thank-you page, once per lead,
 * with transaction_id = lead reference), consultation_booked (Calendly), email_click.
 * No names, emails or phone numbers are ever sent to Google.
 */
window.SA_CONFIG = {
  gtmId: "",
  ga4Id: "G-Y0L27MEWLC",
  adsId: "AW-843847275",
  adsLeadLabel: "JCscCNXal8UdEOussJID",
  calendlyUrl: "",
  leadApi: "https://9r19fvd1ok.execute-api.us-east-2.amazonaws.com/v1/lead"
};
