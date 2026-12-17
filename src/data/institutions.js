// FICTIONAL DEMONSTRATION ACCOUNTS for the Institution Portal.
// They stand for the kinds of public bodies that could use the platform. They are not
// real accounts, and the platform is not affiliated with any real institution.
// Display names are translated in src/i18n (keys "inst.<id>").

export const INSTITUTIONS = [
  { id: 'mun-nicosia', type: 'municipality', district: 'Nicosia' },
  { id: 'mun-kyrenia', type: 'municipality', district: 'Kyrenia' },
  { id: 'mun-famagusta', type: 'municipality', district: 'Famagusta' },
  { id: 'mun-morphou', type: 'municipality', district: 'Morphou' },
  { id: 'mun-iskele', type: 'municipality', district: 'Iskele' },
  { id: 'mun-lefke', type: 'municipality', district: 'Lefke' },
  { id: 'dep-transport', type: 'department', categories: ['Transportation'] },
  { id: 'dep-health', type: 'department', categories: ['Healthcare'] },
  { id: 'dep-education', type: 'department', categories: ['Education'] },
  { id: 'dep-environment', type: 'department', categories: ['Environment', 'Animal Welfare'] },
  { id: 'dep-works', type: 'department', categories: ['Public Infrastructure'] },
  { id: 'dep-safety', type: 'department', categories: ['Public Safety'] },
  { id: 'dep-digital', type: 'department', categories: ['Digital Government'] },
  { id: 'dep-economy', type: 'department', categories: ['Economy', 'Other'] },
];

export const institutionById = (id) => INSTITUTIONS.find((i) => i.id === id) || null;

/** Is this proposal the responsibility of this institution? */
export function inScope(inst, p) {
  if (!inst) return false;
  return inst.type === 'municipality' ? p.district === inst.district : inst.categories.includes(p.category);
}
