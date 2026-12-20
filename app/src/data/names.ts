// Not an import: the package's ES module wrapper comes out empty on web.
const { englishDataset, englishRecommendedTransformers, parseRawPattern, RegExpMatcher } =
  require('obscenity') as typeof import('obscenity');

const HANDLE_MINIMUM = 3;
export const NAME_MAXIMUM = 20;

const english = englishDataset.build();
// Catches spaced-out and number-swapped spellings too, such as "sh1t".
const matcher = new RegExpMatcher({
  ...english,
  ...englishRecommendedTransformers,
  // Real surnames the word list would otherwise block.
  whitelistedTerms: [...(english.whitelistedTerms ?? []), 'dickson', 'dickinson', 'dikshit'],
  blacklistedTerms: [
    ...(english.blacklistedTerms ?? []),
    { id: 9001, pattern: parseRawPattern('hitler') },
    { id: 9002, pattern: parseRawPattern('kkk') },
  ],
});
/** Only blocked as whole words, because they sit inside real names such as Nazir. */
const wholeWords = ['nazi', 'nazis', 'kys'];
/** Names that could pass for the people running the app. */
const reserved = ['admin', 'administrator', 'mod', 'moderator', 'staff', 'support', 'help', 'official'];

export function isOffensive(text: string) {
  const words = text.toLowerCase().split(/[^a-z]+/);
  return (
    matcher.hasMatch(text) ||
    matcher.hasMatch(text.replace(/[^\p{L}\p{N}]/gu, '')) ||
    words.some((word) => wholeWords.includes(word))
  );
}

export const toHandle = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, NAME_MAXIMUM);

/**
 * What is wrong with a name, or undefined if it is fine. These checks only help people choose:
 * the server has to repeat them, because an app can be changed by whoever runs it.
 */
export function nameProblem(name: string) {
  if (!name.trim()) return 'Enter a name. A nickname is fine.';
  if (isOffensive(name)) return 'That name isn’t allowed. Try another.';
}

export function handleProblem(handle: string, taken: (string | undefined)[]) {
  if (handle.length < HANDLE_MINIMUM) return `Use at least ${HANDLE_MINIMUM} letters or numbers.`;
  const plain = handle.replace(/[\d_]/g, '');
  if (isOffensive(handle) || reserved.includes(plain) || plain.startsWith('bouldr'))
    return 'That username isn’t allowed. Try another.';
  if (taken.includes(handle)) return `@${handle} is taken. Try another.`;
}
