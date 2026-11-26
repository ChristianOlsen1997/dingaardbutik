/** Product hints from the shop description, not its name or address.
 * Missing icons mean unknown, not that the product is unavailable.
 */
const definitions = [
  { emoji: "🥕", label: "Grøntsager", pattern: /(?<![\p{L}])(?:grøntsager(?:ne)?|grønt|kartofler|gulerødder|rodfrugter|asparges|tomater|kål)(?![\p{L}])/u },
  { emoji: "🥚", label: "Æg", pattern: /(?<![\p{L}])(?:(?:frilands|græs|hønse|økologiske)?æg(?:salg)?)(?![\p{L}])/u },
  { emoji: "🥩", label: "Kød", pattern: /(?<![\p{L}])(?:(?:okse|svine|grise|lamme|kalve|frilands|kyllinge|gede|vildt)?kød|pølser|pålæg|bøffer|bacon|fjerkræ)(?![\p{L}])/u },
  { emoji: "🍎", label: "Frugt", pattern: /(?<![\p{L}])(?:frugt|frugter|æbler|pærer|blommer|kirsebær|jordbær|hindbær|blåbær|bær)(?![\p{L}])/u },
] as const;
export function farmProductBadges(description: string) {
  // Avoid turning negative or historical statements into positive claims.
  const statements = description.toLocaleLowerCase("da").split(/[.!?;\n]/)
    .filter(text => !/(?<![\p{L}])(?:ikke|ingen|uden|ophørt|tidligere|udsolgt)(?![\p{L}])/u.test(text));
  return definitions.filter(product => statements.some(text => product.pattern.test(text)))
    .map(({ emoji, label }) => ({ emoji, label }));
}

/** Editorial fallback only: first explicitly mentioned category, not a verified primary product. */
export function primaryFarmProduct(description: string) {
  const statements = description.toLocaleLowerCase("da").split(/[.!?;\n]/)
    .filter(text => !/(?<![\p{L}])(?:ikke|ingen|uden|ophørt|tidligere|udsolgt)(?![\p{L}])/u.test(text));
  for (const statement of statements) {
    const matches = definitions.map(product => ({ label: product.label, index: statement.search(product.pattern) }))
      .filter(match => match.index >= 0).sort((a, b) => a.index - b.index);
    if (matches.length) return matches[0].label;
  }
  return "Ukendt" as const;
}
