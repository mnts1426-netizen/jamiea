/* Who can sign up, and how.

   Testing period: anyone can make an account with a name, a username and a password,
   and it is active straight away. To go back to approval by the owner, set OPEN_TESTING
   to false AND put back the stricter "create" rule in firestore.rules (see docs/decisions.md). */
export const OPEN_TESTING = true;

/* Firebase sign-in needs an email, so a username is stored as <username>@USERNAME_DOMAIN.
   No mail is ever sent to these addresses. */
export const USERNAME_DOMAIN = "users.jamiea.app";

/** 3 to 30 English letters, digits, dot, dash or underscore. */
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

export const normalizeUsername = (u: string) => u.trim().toLowerCase();

/** What the student typed in the login box: a username, or a full email (the owner's account). */
export const loginToEmail = (input: string) => {
  const v = input.trim();
  return v.includes("@") ? v : `${normalizeUsername(v)}@${USERNAME_DOMAIN}`;
};

/** The username for an account made with one, otherwise "". */
export const emailToUsername = (email: string | null | undefined) =>
  email && email.toLowerCase().endsWith(`@${USERNAME_DOMAIN}`) ? email.slice(0, -USERNAME_DOMAIN.length - 1) : "";
