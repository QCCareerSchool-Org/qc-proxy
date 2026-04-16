import crypto from 'node:crypto';

export const isValidSecret = (expectedSecret: string | undefined, actualSecret: string | undefined): boolean => {
  if (!expectedSecret || !actualSecret) {
    return false;
  }

  const expected = Buffer.from(expectedSecret);
  const actual = Buffer.from(actualSecret);

  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};
