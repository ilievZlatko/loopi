/**
 * Facts only the project's owner can decide. While one is null, the pages show a
 * "To decide" note in its place. All of them must be filled in before the site goes live.
 */
export const site: {
  /** Where people write to for support and privacy questions. */
  email: string | null;
  /** The person or company behind Loopi, with the address. */
  owner: string | null;
  /** The companies that host the server and send the emails. */
  processors: string | null;
} = {
  email: null,
  owner: null,
  processors: null,
};
