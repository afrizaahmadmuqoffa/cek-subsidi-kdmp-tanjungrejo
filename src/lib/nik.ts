export function stripNik(value: string): string {
  return value.replace(/\D/g, "");
}

export function limitNik(value: string): string {
  return stripNik(value).slice(0, 16);
}

export function isValidNik(value: string): boolean {
  return /^\d{16}$/.test(value);
}

export function formatNik(value: string): string {
  const digits = stripNik(value);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function maskNik(value: string): string {
  const digits = stripNik(value);
  if (digits.length < 10) return "****";
  return `${digits.slice(0, 6)}******${digits.slice(-4)}`;
}
