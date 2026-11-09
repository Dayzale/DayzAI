/**
 * DayzAI Text Normalizer & Math Clean Engine
 * Eliminates raw LaTeX, dollar signs ($$, $), backslashes, and cryptic markup
 * so answers appear in clean, natural, human-friendly Russian notation.
 */

// Map of Greek letters
const GREEK_MAP: Record<string, string> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  Delta: 'Δ',
  epsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  Theta: 'Θ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  Lambda: 'Λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  Pi: 'Π',
  rho: 'ρ',
  sigma: 'σ',
  Sigma: 'Σ',
  tau: 'τ',
  phi: 'φ',
  Phi: 'Φ',
  chi: 'χ',
  psi: 'ψ',
  Psi: 'Ψ',
  omega: 'ω',
  Omega: 'Ω',
};

// Map of superscripts
const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  'n': 'ⁿ',
  'x': 'ˣ',
  'y': 'ʸ',
};

// Map of subscripts
const SUBSCRIPTS: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  'a': 'ₐ',
  'e': 'ₑ',
  'o': 'ₒ',
  'x': 'ₓ',
  '1,2': '₁,₂',
};

/**
 * Replaces nested fractions \frac{num}{den} with (num) / (den) or num / den
 */
function replaceFractions(str: string): string {
  let result = str;
  let prev = '';
  let count = 0;
  while (prev !== result && count < 6) {
    prev = result;
    count++;
    result = result.replace(/\\?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, (_match, num, den) => {
      const trimmedNum = num.trim();
      const trimmedDen = den.trim();
      const needsParenNum = /[\s+\-*/=]/.test(trimmedNum) && !trimmedNum.startsWith('(');
      const needsParenDen = /[\s+\-*/=]/.test(trimmedDen) && !trimmedDen.startsWith('(');
      const cleanNum = needsParenNum ? `(${trimmedNum})` : trimmedNum;
      const cleanDen = needsParenDen ? `(${trimmedDen})` : trimmedDen;
      return `${cleanNum} / ${cleanDen}`;
    });
  }
  return result;
}

/**
 * Replaces square and n-th roots: \sqrt{x} -> √(x), \sqrt[3]{x} -> ³√(x)
 */
function replaceRoots(str: string): string {
  let result = str;
  // \sqrt[n]{x}
  result = result.replace(/\\?sqrt\s*\[([^\]]+)\]\s*\{([^{}]+)\}/g, (_match, n, inner) => {
    const power = n.trim() === '3' ? '³' : n.trim() === '4' ? '⁴' : `(${n.trim()})`;
    return `${power}√(${inner.trim()})`;
  });

  // \sqrt{x}
  let prev = '';
  let count = 0;
  while (prev !== result && count < 6) {
    prev = result;
    count++;
    result = result.replace(/\\?sqrt\s*\{([^{}]+)\}/g, (_match, inner) => {
      const trimmed = inner.trim();
      if (/^[0-9a-zA-Z]$/.test(trimmed)) {
        return `√${trimmed}`;
      }
      return `√(${trimmed})`;
    });
  }
  return result;
}

/**
 * Transforms superscripts and subscripts
 */
function replaceExponentsAndIndices(str: string): string {
  let result = str;

  // x^{2} or x^2
  result = result.replace(/([a-zA-Z0-9\)])\^\{([0-9nxy+\-]+)\}/g, (_m, base, exp) => {
    const converted = exp.split('').map((c: string) => SUPERSCRIPTS[c] || c).join('');
    return `${base}${converted}`;
  });
  result = result.replace(/([a-zA-Z0-9\)])\^([0-9nxy])/g, (_m, base, exp) => {
    return `${base}${SUPERSCRIPTS[exp] || '^' + exp}`;
  });

  // x_{1,2} or x_{1}
  result = result.replace(/([a-zA-Z0-9])\_\{([0-9aeox,\-]+)\}/g, (_m, base, sub) => {
    if (sub === '1,2') return `${base}₁,₂`;
    const converted = sub.split('').map((c: string) => SUBSCRIPTS[c] || c).join('');
    return `${base}${converted}`;
  });
  result = result.replace(/([a-zA-Z0-9])\_([0-9aeox])/g, (_m, base, sub) => {
    return `${base}${SUBSCRIPTS[sub] || '_' + sub}`;
  });

  return result;
}

/**
 * Full sanitization of raw LaTeX, cryptic math codes, and markup artifacts.
 * Returns clean, beautiful text in standard school notation.
 */
export function sanitizeMathHieroglyphs(text: string): string {
  if (!text) return '';

  let out = text;

  // 1. Remove LaTeX environments: \begin{aligned} ... \end{aligned}, \begin{cases}, etc.
  out = out.replace(/\\?begin\s*\{[a-zA-Z*]+\}/g, '');
  out = out.replace(/\\?end\s*\{[a-zA-Z*]+\}/g, '');

  // 2. Unpack font and boxing wrappers repeatedly: \mathbf{146^\circ}, \text{...}, \boxed{...}
  let prevUnpack = '';
  let unpackCount = 0;
  while (prevUnpack !== out && unpackCount < 6) {
    prevUnpack = out;
    unpackCount++;
    out = out.replace(/\\?(mathbf|textbf|textit|text|mathrm|mathit|operatorname|boxed|boldsymbol|underline)\s*\{([^{}]+)\}/g, '$2');
  }

  // 3. Process degree symbols in all shapes: ^\circ, ^{\circ}, \circ, ^circ, \degree
  out = out.replace(/\^\{\\?circ\}/g, '°');
  out = out.replace(/\^\\?circ\b/g, '°');
  out = out.replace(/\\circ\b/g, '°');
  out = out.replace(/\\degree\b/g, '°');
  out = out.replace(/(\d+)\^circ\b/g, '$1°');

  // 4. Arrows & logic operators
  out = out.replace(/\\?(Rightarrow|implies)\b/g, ' → ');
  out = out.replace(/\\?Leftarrow\b/g, ' ← ');
  out = out.replace(/\\?Leftrightarrow\b/g, ' ⇔ ');
  out = out.replace(/\\?rightarrow\b/g, ' → ');
  out = out.replace(/\\leftarrow\b/g, ' ← ');
  out = out.replace(/\\to\b/g, ' → ');

  // 5. Common math operators (strictly requiring backslash to prevent corrupting text words like Dayzale, in, to)
  out = out.replace(/\\times\b/g, ' × ');
  out = out.replace(/\t+imes\b/g, ' × ');
  out = out.replace(/\\cdot\b/g, ' · ');
  out = out.replace(/\\pm\b/g, ' ± ');
  out = out.replace(/\\mp\b/g, ' ∓ ');
  out = out.replace(/\\approx\b/g, ' ≈ ');
  out = out.replace(/\\(?:neq|ne)\b/g, ' ≠ ');
  out = out.replace(/\\(?:leq|le)\b/g, ' ≤ ');
  out = out.replace(/\\(?:geq|ge)\b/g, ' ≥ ');
  out = out.replace(/\\infty\b/g, '∞');
  out = out.replace(/\\in\b/g, ' ∈ ');
  out = out.replace(/\\subset\b/g, ' ⊂ ');
  out = out.replace(/\\cup\b/g, ' ∪ ');
  out = out.replace(/\\cap\b/g, ' ∩ ');
  out = out.replace(/\\sum\b/g, '∑');
  out = out.replace(/\\prod\b/g, '∏');
  out = out.replace(/\\int\b/g, '∫');

  // 6. Process fractions & roots
  out = replaceFractions(out);
  out = replaceRoots(out);

  // 7. Greek letters
  for (const [name, sym] of Object.entries(GREEK_MAP)) {
    const reg = new RegExp(`\\\\?${name}\\b`, 'g');
    out = out.replace(reg, sym);
  }

  // 8. Functions: \sin, \cos, \tan, etc.
  out = out.replace(/\\?(sin|cos|tan|ctg|tg|cot|log|ln|lim|arcsin|arccos|arctan)\b/g, '$1');

  // 9. Bracket wrappers
  out = out.replace(/\\?left\(/g, '(');
  out = out.replace(/\\?right\)/g, ')');
  out = out.replace(/\\?left\[/g, '[');
  out = out.replace(/\\?right\]/g, ']');
  out = out.replace(/\\?left\\?\{/g, '{');
  out = out.replace(/\\?right\\?\}/g, '}');
  out = out.replace(/\\?left\|/g, '|');
  out = out.replace(/\\?right\|/g, '|');
  out = out.replace(/\\?left\./g, '');
  out = out.replace(/\\?right\./g, '');

  // 10. Spacing macros
  out = out.replace(/\\?(quad|qquad)\b/g, '   ');

  // 11. Exponents and Indices
  out = replaceExponentsAndIndices(out);

  // 12. Strip $$ ... $$ blocks
  out = out.replace(/\$\$\s*([\s\S]*?)\s*\$\$/g, '$1');

  // 13. Strip all single $ around expressions: $x$, $180 - 34 = 146°$, etc.
  // In Russian educational text, $ is never intended as currency when paired:
  out = out.replace(/\$([^\$\n]+?)\$/g, '$1');

  // If there are stray single $ remaining, clean them if next to math symbols or numbers
  out = out.replace(/\$([0-9a-zA-Z°]+)/g, '$1');
  out = out.replace(/([0-9a-zA-Z°]+)\$/g, '$1');

  // 14. Clean lingering backslashes
  out = out.replace(/\\+/g, '');

  // 15. Normalize double spaces
  out = out.replace(/[ \t]{2,}/g, ' ');

  // Protect company and brand name
  out = out.replace(/Dayza\s*≤\s*/gi, 'Dayzale ');
  out = out.replace(/Dayza\s*le\b/gi, 'Dayzale');

  return out.trim();
}

/**
 * Text cleaner specifically for Text-To-Speech (audio reading)
 * Converts math into natural spoken words instead of cryptic symbols
 */
export function cleanForSpokenAudio(raw: string): string {
  if (!raw) return '';

  let speech = sanitizeMathHieroglyphs(raw);

  // Translate math symbols to natural Russian speech
  speech = speech
    .replace(/```[\s\S]*?```/g, ' Блок с кодом. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
    .replace(/°/g, ' градусов ')
    .replace(/√\(([^)]+)\)/g, ' корень из $1 ')
    .replace(/√([0-9a-zA-Z]+)/g, ' корень из $1 ')
    .replace(/([0-9a-zA-Z]+)\s*\/\s*([0-9a-zA-Z]+)/g, ' $1 разделить на $2 ')
    .replace(/\b([0-9a-zA-Z]+)\s*·\s*([0-9a-zA-Z]+)/g, ' $1 умножить на $2 ')
    .replace(/\b([0-9a-zA-Z]+)\s*×\s*([0-9a-zA-Z]+)/g, ' $1 умножить на $2 ')
    .replace(/²/g, ' в квадрате ')
    .replace(/³/g, ' в кубе ')
    .replace(/→/g, ' следовательно ')
    .replace(/±/g, ' плюс-минус ')
    .replace(/≠/g, ' не равно ')
    .replace(/≤/g, ' меньше либо равно ')
    .replace(/≥/g, ' больше либо равно ')
    .replace(/≈/g, ' приблизительно равно ')
    .replace(/=/g, ' равно ')
    .replace(/\+/g, ' плюс ')
    .replace(/-/g, ' минус ')
    .replace(/[#*_~>\[\]\(\)\$\|\{\}\^]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return speech.slice(0, 1000);
}
