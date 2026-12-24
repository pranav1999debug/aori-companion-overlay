// The worked solution Aori last wrote, handed from her screen to the Solution screen.
let current = "";

export function setSolution(markdown: string): void {
  current = markdown;
}

export function getSolution(): string {
  return current;
}

/** Notes fit to read as plain text: headings, emphasis and maths marks removed, the working kept. */
export function readableSolution(markdown: string): string {
  return markdown
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, maths: string) => `\n${maths.trim()}\n`)
    .replace(/\$([^$\n]+)\$/g, "$1")
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\(times|cdot)/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\pm/g, "±")
    .replace(/\\(leq|le)\b/g, "≤")
    .replace(/\\(geq|ge)\b/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\(Rightarrow|implies|rightarrow|to)\b/g, "→")
    .replace(/\\(?:text|mathrm|mathbf|boxed)\{([^{}]*)\}/g, "$1")
    .replace(/\\(left|right|,|;|!|quad|qquad)/g, " ")
    .replace(/\\([a-zA-Z]+)/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^>\s?/gm, "Tip: ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^---+$/gm, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
