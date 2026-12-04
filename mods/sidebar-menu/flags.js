// Shared by the sidebar menu and tree. Terminal addresses include the machine.
export const FLAGS = "black-sun.flagged";
export const flagged = (state, address) => Array.isArray(state) && state.includes(address);

export function toggleFlag(state, address) {
  const flags = Array.isArray(state) ? state : [];
  return flags.includes(address) ? flags.filter((id) => id !== address) : [...flags, address];
}
