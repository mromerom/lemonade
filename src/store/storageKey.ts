/** Where a language's learner is saved. Spanish keeps the key it had before there were others. */
export const learnerKey = (code: string) => (code === 'es' ? 'lemonade:learner:v2' : `lemonade:learner:v2:${code}`);
