/** IDs supplied to Firestore path interpolation must be a single document segment. */
export function isDocumentId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 &&
    Buffer.byteLength(value, "utf8") <= 1500 && !/[\/\x00-\x1f\x7f]/.test(value) &&
    value !== "." && value !== ".." && !/^__.*__$/.test(value);
}
