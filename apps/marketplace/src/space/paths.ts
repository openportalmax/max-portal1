export const mySpacesPath = "/space/mine";

const spaceId = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

export function isSpaceId(id: string) {
  return id.length === 36 && spaceId.test(id);
}

/** The URL identifies a space. The Worker still resolves the owner on every request. */
export function spaceSignInReturn(to: string): string | null {
  if (to === mySpacesPath) return to;
  const prefix = mySpacesPath + "/";
  return to.startsWith(prefix) && isSpaceId(to.slice(prefix.length))
    ? to
    : null;
}
