export const formatPhoneNumber = (value: string) => {
  let digits = value.replace(/\D/g, "");
  digits = digits.replace(/^1+/, "");
  digits = digits.slice(0, 10);
  if (digits.length === 0) return "+1 ";
  if (digits.length <= 3) return `+1 (${digits}`;
  if (digits.length <= 6)
    return `+1 (${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `+1 (${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
};
