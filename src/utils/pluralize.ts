/**
 * Склоняет существительные в зависимости от числа.
 *
 * @param number - Число (например, 1, 2, 5, 21)
 * @param forms - Массив из трех форм слова: [1 пара, 2 пары, 5 пар]
 * @returns Правильная форма слова
 */
export const pluralize = (
  number: number,
  forms: [string, string, string],
): string => {
  const n = Math.abs(number);
  const n10 = n % 10;
  const n100 = n % 100;

  if (n100 >= 11 && n100 <= 14) {
    return forms[2];
  }

  if (n10 === 1) {
    return forms[0];
  }

  if (n10 >= 2 && n10 <= 4) {
    return forms[1];
  }

  return forms[2];
};
