/** Reason, label, and the hours we have to resolve it (IT Rules, as amended in February 2026). */
export const REASONS = [
  ['creator_removal', 'I made this and want it removed', 168],
  ['copyright', 'It uses someone’s work without permission', 168],
  ['wrong_info', 'Something on the page is wrong or misleading', 168],
  ['privacy', 'It involves my personal data, or I want my data deleted', 168],
  ['unlawful', 'It is unlawful or harmful', 36],
  ['intimate', 'Sexual or intimate imagery, or impersonation', 2],
  ['other', 'Something else', 168],
] as const;
