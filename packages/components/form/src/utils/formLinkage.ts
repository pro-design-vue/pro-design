export function getLinkageTargetKeys(keys: string[], fieldKey: string): string[] {
  const prefix = `${fieldKey}:`
  return keys.filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length))
}

export function shouldApplyLinkageDisabled(
  explicitDisabled: boolean | undefined,
  linkedDisabled: boolean,
): boolean {
  return explicitDisabled === true || linkedDisabled
}
