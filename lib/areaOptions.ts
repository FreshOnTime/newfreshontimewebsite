export const areaOptions = ['Sri Lanka', 'Colombo', 'Kandy', 'Galle', 'Negombo', 'Jaffna', 'Kurunegala', 'Anuradhapura', 'Matara', 'Nuwara Eliya', 'Batticaloa', 'Trincomalee', 'Ratnapura', 'Badulla', 'Gampaha', 'Maharagama', 'Nugegoda', 'Dehiwala', 'Mount Lavinia', 'Battaramulla', 'Rajagiriya'];

/** Towns matching the typed text: prefix matches first, then other substring matches. */
export function filterAreas(query: string, options: readonly string[] = areaOptions): string[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...options];
  const starts = options.filter(option => option.toLowerCase().startsWith(needle));
  const contains = options.filter(option => !starts.includes(option) && option.toLowerCase().includes(needle));
  return [...starts, ...contains];
}
