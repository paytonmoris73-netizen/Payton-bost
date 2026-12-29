/** Challenge Relay codes identify a library challenge. They carry no user data. */
export const relayCode = (challengeId: string) => `SU-${challengeId.toUpperCase()}`;

export const parseRelayCode = (raw: string): string | null => {
  const match = raw.trim().match(/(?:^|\/relay\/|\b)(?:SU-)?([a-z]{2}-[a-z]+)\/?$/i);
  return match ? match[1].toLowerCase() : null;
};

export const relayLink = (challengeId: string, base: string | undefined) =>
  base ? `${base.replace(/\/+$/, '')}/relay/${challengeId}` : null;

export const relayMessage = (title: string, challengeId: string, link: string | null) =>
  `I'm taking on "${title}" on STREAKUP. Join me? Small wins, real momentum.\n` +
  (link ? link : `Relay code: ${relayCode(challengeId)}`);
