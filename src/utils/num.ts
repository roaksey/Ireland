export const pctToNum = (p: string | number) =>
  typeof p === "number" ? p : Number(String(p).replace("%",""))

export const rangeToNums = (r: string) => {
  // "15-25%" -> [15,25]
  const [lo, hi] = r.split("-")
  return [pctToNum(lo), pctToNum(hi)]
}
