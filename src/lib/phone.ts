/** Accept local Danish numbers and country codes already supplied by the owner. */
export function internationalPhone(phone: string) {
  const number = phone.replace(/[\s().-]/g, "").replace(/^00/, "+");
  return number.startsWith("+") ? number : `+45${number}`;
}
