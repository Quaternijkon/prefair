export function generateId(): string {
  return crypto.randomUUID();
}

export function isValidId(id: string): boolean {
  return /^[a-f0-9-]{36}$/.test(id);
}
