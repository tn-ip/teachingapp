/**
 * Skill tags for a missed bank question, and the draw for a generated drill.
 *
 * Archetypes are the pool `tpl` values (J10 map scale is M1–M3; ratio and rate are R1–R3).
 * A miss maps onto those tags only when the stem is a clear example of that pattern.
 * Anything else is left untagged. For stages other than J1, J2, J4, J7, J8,
 * J9, J11, J16, J18, C11, C17, and C4, an untagged miss still shuffles the whole pool.
 * J1, J2, J4, J7, J8, J9, J11, J16, J18, C11, C17, and C4 do not: each wrong bank
 * question draws exactly two items of its own tag, or a Choose bucket, or
 * nothing.
 *
 * Anti-adjacent is the stronger rule for that five-item draw: the next item
 * is a different tpl whenever another one is still available. One matched tag
 * therefore fills 3 of 5 places (1st, 3rd, 5th) and the other two places are
 * different tags. Generator bands break the remaining ties. An unmatched
 * drill takes Easy archetypes before Medium and Hard. A filler is the easiest
 * different archetype still available. J7–J9 items have no band, so this
 * tie-break does not change those draws. The J1, J2, J4, J7, J8, J9, J11,
 * J16, J18, C11, C17, and C4 remedial pairs do not use that five-item draw.
 *
 * J7 Indices
 * - I6 reciprocal of a power, times another power: (1/9^555)·3^444
 * - I3 negative index, and also I2 or I4 when that negative index sits in a quotient
 * - I4 quotient of integer bases with the same prime (8^n/4^n)
 * - I2 quotient with a letter base: (2x^4)^3 / 2x^5
 * - I5 integer bases, no fraction: 8^222·5^666, 4^{n+2}3^{2n+4}
 * - I1 (number × letter)^power times a power of that letter
 * - no tag when the stem is none of those (for example x^3(2x+x))
 * A mapped miss then takes exactly two pool items of the primary tpl (a
 * different stem in the pair). A soft dual stays on the pedigree. The drill
 * uses one tag: same-base with parameter n prefers I4 over I1, an outer
 * reciprocal × power prefers I6 over I3, and a negative index prefers I3
 * over I2 only. There is no seventh I tag. With no I tag, a
 * WQG Choose bucket may still apply: PQN product / quotient / negative →
 * I1|I2|I3, I4 same-base with n → I4, DBR different bases or reciprocal ×
 * power → I5|I6. Easy before Medium before Hard inside the bucket. J7 items
 * have no generator band, so a Choose pair is a shuffle when every item is
 * unbanded. A stem that matches none of those is left unmatched. Those two
 * slots are skipped. They are not filled from the rest of the pool, and no
 * new I tag is invented for them. Teaching App will ask DSE Math Check +
 * Weekly Question Generator for unmatched stems.
 *
 * J8 Identities
 * - ID2 the asked value is a ratio (a:b or a:b:c)
 * - ID1 every other constant-ask identity (compare coefficients for one
 *   constant), including a clean product ≡ square+k and a product with an
 *   extra ± term ≡ square+β.
 * Practice tags are only ID1 and ID2. An ID2 miss draws two items from the
 * 70 ID2 pool items. An ID1 miss draws two items from the 230 non-ratio
 * items: pool ID1, ID3, and ID4 are folded into one bag at pick time. There
 * is no Practice Choose bucket for J8.
 *
 * J9 Factorization / expansion
 * - F5 product of brackets, then add or subtract another term
 * - F3 a square minus a square: a bracket or a whole number as one square,
 *   or a pure difference of squares (x^2 − y^2, x^2 − 9) with nothing else
 * - F2 a product of brackets to expand
 * - F1 grouping / difference of squares ± linear terms (u^2 − v^2 − 5u + 5v,
 *   or a^2 − b^2 + 2b − 1). The square coefficients are perfect squares.
 *   There is no cross term (mn, xy).
 * - F4 a quadratic with a cross term plus at least one linear term
 * - no tag when the stem is none of those
 * A mapped miss then takes exactly two pool items of that tpl (a different
 * stem in the pair). With no F tag, a WQG Choose bucket may still apply:
 * QL → F1|F4, DS → F3, EX → F2|F5. J9 items have no generator band, so the
 * pair is a shuffle inside the bucket. A stem that matches none of those is
 * left unmatched. Those two slots are skipped. They are not filled from the
 * rest of the pool, and no new F tag is invented for them. Teaching App will
 * ask DSE Math Check + Weekly Question Generator for unmatched stems.
 *
 * J10 Ratio, rate, map scale
 * - M1 actual area and map area given, ask for the scale
 * - M2 scale and map area given, ask for the actual area
 * - M3 scale and actual area given, ask for the map area
 * - no tag for ratio, speed, or mixture stems. The drill then shuffles the pool.
 *
 * J1 Change of subjects
 * - CS7 sum of two single-letter fractions equals an integer: a/x + b/y = 3
 * - CS4 two fractions whose denominators are a constant or one letter
 * - CS8 fraction = fraction, and a denominator is a sum or difference
 * - CS5 the formula is already solved for one letter, and the asked letter
 *   sits in a denominator: k = 5/(2m) + n, or h = 3 - 5/(k+4)
 * - CS6 capital·letter = (integer·letter + capital)·capital
 * - CS3 integer(letter ± letter) = a linear expression
 * - CS1 letter(letter ± integer) = a linear expression
 * - CS2 (integer ± letter) / letter = integer, or a plain linear equation
 *   such as 5 − 3m = 2n
 * - no tag when the stem is none of those shapes
 * A mapped miss then takes exactly two pool items of that tpl (a different
 * stem in the pair). With no CS tag, a WQG Choose bucket may still apply:
 * CF cross / proportion → CS4|CS8, BR brackets / expand → CS1|CS3,
 * FR formula / fractions → CS5|CS6|CS7, LN linear rearrange → CS2.
 * Easy before Medium before Hard inside the bucket. A stem that matches
 * none of those is left unmatched. Those two slots are skipped. They are
 * not filled from the rest of the pool, and no new CS tag is invented for
 * them. Teaching App will ask DSE Math Check + Weekly Question Generator
 * for unmatched stems.
 *
 * J2 Significant figure
 * - RS8 awkward leading zeros 0.00… on a round-off statement
 * - RS3 mixed s.f. and d.p. traps. A bare value = is this form: the option
 *   labels are the trap. So is an expression such as 1/π^4 or √333
 *   (nearest integer included). 0.032, 0.050, and 0.076 stay here
 * - RS1 round-off, significant figures only
 * - RS2 round-off, decimal places only
 * - RS4 an inequality, then which rounding statement is true
 * - RS6 the range after rounding down
 * - RS7 the range after rounding up
 * - RS5 the range after "correct to …"
 * A mapped miss then takes exactly two pool items of the primary tpl (a
 * different stem in the pair). A soft dual stays on the pedigree. The drill
 * uses one tag: awkward 0.00… prefers RS8 over RS3 and the other round-off
 * tags, mixed s.f./d.p. prefers RS3 over RS1 and RS2, round-down prefers
 * RS6 over RS5, round-up prefers RS7 over RS5, and an inequality prefers
 * RS4 over the other range tags. With no RS tag, a WQG Choose bucket may
 * still apply: RO round-off → RS1|RS2|RS3|RS8, IR inequality or range →
 * RS4|RS5|RS6|RS7. RO is the easier bucket when a stem could sit in both.
 * Easy before Medium before Hard inside the bucket. A stem that matches
 * none of those is left unmatched. Those two slots are skipped. They are
 * not filled from the rest of the pool, and no new RS tag is invented for
 * them. Teaching App will ask DSE Math Check + Weekly Question Generator
 * for unmatched stems.
 *
 * J18 Sequences
 * - DP a figure pattern that adds a plain integer of dots each step
 *   ("adding N dots" with N a constant).
 * - DV a figure pattern that adds an expression in n dots each step
 *   ("adding n / 2n / 2n + c dots").
 * - SQ stems (a_n sequence, no figure pattern) are left unmatched: there is
 *   no SQ remirror, so their two slots are skipped.
 * A mapped miss takes exactly two pool items of that tpl (DP or DV). A SQ
 * miss is skipped. Teaching App will ask DSE Math Check + Weekly Question
 * Generator for unmatched stems.
 *
 * J11 Simultaneous equations
 * - SE7 a journey at two speeds
 * - SE6 the sum and the product of two positive numbers
 * - SE5 ticket prices, and one quantity is a multiple of the other
 * - SE4 one person has several times as many, then gives some away
 * - SE3 a ratio of two groups and a total
 * - SE2 one group is a percentage more or less than the other
 * - SE1 two linear equations, a chain of equal expressions, or the price of two items
 * - no tag when the stem is none of those
 * A mapped miss then takes exactly two pool items of that tpl (a different
 * stem in the pair). With no SE tag, a WQG Choose bucket may still apply:
 * Prices/%% → SE1|SE2, story (ratio, transfer, tickets) → SE3|SE4|SE5,
 * other equation or two-leg speed wording → SE6|SE7, Easy before Medium
 * before Hard inside the bucket. A stem that matches none of those is left
 * unmatched. Those two slots are skipped. They are not filled from the rest
 * of the pool, and no new SE tag is invented for them.
 *
 * C11 Variations
 * - V2 which expression must be constant
 * - V4 a percentage increase or decrease, then what happens to the other quantity
 * - V3 partly, partial variation, a sum of two parts, or k plus a varying part
 * - V5 I / II / III, which of the following are true
 * - V1 plain evaluate-the-law: varies, two "when" values, ask for another value
 * A mapped miss then takes exactly two pool items of the primary tpl (a
 * different stem in the pair). A soft dual stays on the pedigree. The drill
 * uses one tag, in this order: "must be constant" prefers V2, a %-change
 * consequence prefers V4, partly / k+variation / partial variation prefers
 * V3 over V1, and I/II/III which-are-true prefers V5 over a plain evaluate.
 * With no V tag, a WQG Choose bucket may still apply: CT constant → V2,
 * PC percentage change → V4, VL variation law → V1|V3|V5. CT is the easier
 * bucket, then PC, then VL. Inside VL, a softer partial, roman, or "when"
 * cue picks one of V1, V3, or V5 with those same priorities. Otherwise the
 * pair is Easy before Medium before Hard across V1, V3, and V5. A stem that
 * matches none of those is left unmatched. Those two slots are skipped.
 * They are not filled from the rest of the pool, and no new V tag is
 * invented for them. Teaching App will ask DSE Math Check + Weekly Question
 * Generator for unmatched stems.
 *
 * J4 Percentage
 * - P1 two sales at the same selling price: gain r% & lose r% → net
 * - P2 successive % change on one price (increased then decreased), or a
 *   length × width → area change
 * - P3 compound interest (amount or interest, correct to the nearest dollar)
 * - P4 population / composition percentages (school, company, subgroups)
 * - P5 cost / marked price / discount / profit $, or a buy→resell profit chain
 * - P6 relative salaries only
 * A mapped miss then takes exactly two pool items of the primary tpl (a
 * different stem in the pair). A soft dual stays on the pedigree. The drill
 * uses one tag, in this order: equal-SP two sales prefers P1, deposit /
 * compounded / interest prefers P3, successive % or length × width area
 * prefers P2, marked / discount / cost / profit or buy→resell prefers P5,
 * and relative salaries prefers P6. Population / subgroup % is P4 alone.
 * With no P tag, a WQG Choose bucket may still apply: TR (cost / profit /
 * salary / equal-SP) → P1|P5|P6, CM (compound interest) → P3, SC (successive
 * % / composition) → P2|P4. TR is the easier bucket when a stem could sit in
 * more than one, then CM, then SC. Easy before Medium before Hard inside the
 * bucket. A stem that matches none of those is left unmatched. Those two
 * slots are skipped. They are not filled from the rest of the pool, and no
 * new P tag is invented for them. Teaching App will ask DSE Math Check +
 * Weekly Question Generator for unmatched stems.
 *
 * C17 Inequalities in one unknown
 * - I4 least / greatest / smallest / largest integer satisfying
 * - I1 a compound AND of two inequalities ("The solution of … and …")
 * - I2 a compound OR of two inequalities ("The solution of … or …")
 * - I3 a chained inequality whose middle term is a constant (2014
 *   `−3x < 6 < 2x` form, px < m < qx)
 * - I5 any other double / two-expression compound with no and/or
 *   (`a < bx+c ≤ d`, `expr1 < expr2 ≤ expr3`)
 * - I6 "range of (values of) k" and/or "for any" real x
 * The three Practice bags are mutually exclusive and fold at pick time
 * (like J8, not C11's single primary): I3|I5, I1|I2|I4, and I6 alone. There
 * is no Practice Choose bucket for C17. A stem that matches none of those
 * is left unmatched; those two slots are skipped and pinged. They are not
 * filled from the rest of the pool, and no new I tag is invented. Teaching
 * App will ask DSE Math Check + Weekly Question Generator for unmatched
 * stems. Note: C17 I1–I6 are inequality tags and must never be read as J7
 * Indices tags (stage-aware labeling keeps them apart).
 *
 * J16 Statistics
 * - ST5 a pie chart (an angle ↔ amount read, or a comparison of two pie charts)
 * - ST4 I/II/III statements about the mean / median / mode of a list
 * - ST3 the mean and the mode are given and the median is asked
 * - ST2 a combined mean of two groups, or the mean of a remaining group
 * - ST1 a stem-and-leaf median, or the median of an ordered list
 * - ST6 a small-list mean, mode, or range
 * The four Practice bags are mutually exclusive and fold at pick time (like
 * C17, not C11's single primary): ST1|ST6, ST2 alone, ST3|ST4, and ST5
 * alone. There is no Practice Choose bucket for J16. A stem that matches
 * none of those is left unmatched; those two slots are skipped and pinged.
 * They are not filled from the rest of the pool, and no new ST tag is
 * invented. Teaching App will ask DSE Math Check + Weekly Question Generator
 * for unmatched stems. ST1 and ST6 are one bag, so an ordered-list or
 * stem-and-leaf median that is not an ST3/ST4 reading prefers ST1 over ST6.
 *
 * C4 More about polynomials
 * - F1 remainder when divided by (x − a), nothing else given
 * - F2 find k so a linear factor divides f
 * - F3 given divisible by one linear, remainder by another
 * - F4 given a factor, evaluate at a related point (over F1)
 * - H1 H.C.F. of monomials (over H2)
 * - H2 L.C.M. (over H1)
 * - H3 third expression from HCF and LCM
 * - H4 simplify a rational / cancel a common factor
 * The three Practice bags are mutually exclusive and fold at pick time
 * (like C17, not C11's single primary): F1|F2|F3|F4, H1|H2|H3, and H4
 * alone. There is no Practice Choose bucket for C4. A stem that matches
 * none of those is left unmatched; those two slots are skipped and pinged.
 * They are not filled from the rest of the pool, and no new F or H tag is
 * invented. Teaching App will ask DSE Math Check + Weekly Question Generator
 * for unmatched stems. C4 F1–F4 collide with J9 Factorization F1–F4, so
 * stage-aware labeling keeps them apart.
 *
 * J19 S3 Probability, C2 Quadratic equations (II),
 * and C3 Functions and Graphs
 * - no tag. A miss warms up the whole pool Easy, then Medium, then Hard,
 *   the same way an unmapped stage drill does.
 *
 * When several misses match, the drill prefers the union of those tags.
 * If two matched tags are both allowed, the easier band is taken first.
 */

import { BAND_RANK, type Difficulty } from "./bank";

export type PoolItem = {
  id: string;
  tpl: string;
  stem: string;
  /** Generator band. Omitted on J7–J9, which stay unordered by difficulty. */
  difficulty?: Difficulty;
};

export function skillsForStem(stageId: string, stem: string): string[] {
  if (stageId === "J1") return skillsJ1(stem);
  if (stageId === "J2") return skillsJ2(stem);
  if (stageId === "J4") return skillsJ4(stem);
  if (stageId === "J7") return skillsJ7(stem);
  if (stageId === "J8") return skillsJ8(stem);
  if (stageId === "J9") return skillsJ9(stem);
  if (stageId === "J10") return skillsJ10(stem);
  if (stageId === "J11") return skillsJ11(stem);
  if (stageId === "J16") return skillsJ16(stem);
  if (stageId === "C11") return skillsC11(stem);
  if (stageId === "C17") return skillsC17(stem);
  if (stageId === "C4") return skillsC4(stem);
  return [];
}

export function skillsForMisses(stageId: string, stems: readonly string[]): string[] {
  const skills: string[] = [];
  const seen = new Set<string>();
  for (const stem of stems) {
    for (const skill of skillsForStem(stageId, stem)) {
      if (seen.has(skill)) continue;
      seen.add(skill);
      skills.push(skill);
    }
  }
  return skills;
}

export function plainMath(stem: string): string {
  return stem
    .replace(/\\equiv/g, "=")
    .replace(/≡/g, "=")
    .replace(/[−–—]/g, "-")
    .replace(/\\\(|\\\)/g, "")
    .replace(/\\(alpha|beta|gamma)/g, (_, name: string) => {
      if (name === "alpha") return "α";
      if (name === "beta") return "β";
      return "γ";
    })
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function compact(stem: string): string {
  return stem
    .replace(/\\\(|\\\)/g, "")
    .replace(/\s+/g, "")
    .replace(/[−–—]/g, "-");
}

function baseVariables(stem: string): string {
  let text = stem
    .replace(/\\(alpha|beta|gamma)/g, (_, name: string) => {
      if (name === "alpha") return "α";
      if (name === "beta") return "β";
      return "γ";
    })
    .replace(/\\\(|\\\)/g, "")
    .replace(/\s+/g, "");
  for (let i = 0; i < 8; i += 1) {
    const next = text.replace(/\^\{[^{}]*\}/g, "");
    if (next === text) break;
    text = next;
  }
  text = text.replace(/\\[a-zA-Z]+/g, "");
  return text.replace(/[^a-zA-Zα-ω]/g, "");
}

function skillsJ7(stem: string): string[] {
  const text = compact(stem);
  const negative = /\^\{-/.test(text);
  const fraction = /\\(?:d)?frac/.test(text);
  const reciprocal = /\\(?:d)?frac\{1\}/.test(text);
  const numeric = baseVariables(stem).length === 0;
  let tags: string[];
  if (reciprocal && !negative) tags = ["I6"];
  else if (negative && fraction) tags = numeric ? ["I3", "I4"] : ["I3", "I2"];
  else if (negative) tags = ["I3"];
  else if (fraction) tags = [numeric ? "I4" : "I2"];
  else if (numeric) tags = ["I5"];
  else if (/\(\d*[a-zα-ω]\)\^/.test(text) && (text.includes("·") || text.includes("\\cdot"))) {
    tags = ["I1"];
  } else tags = [];
  // Soft duals. The other reading stays on the pedigree; j7PrimaryTag picks.
  if (tags.includes("I1") && j7SameBaseParamN(text)) tags = [...tags, "I4"];
  if (tags.includes("I3") && j7OuterReciprocalTimesPower(text)) tags = [...tags, "I6"];
  return tags;
}

/**
 * Exponent variable n on two integer bases of one prime.
 * (4n)^2 · 2^n is both a product and same-base with n.
 */
function j7SameBaseParamN(text: string): boolean {
  if (!/\^\{[^}]*n[^}]*\}|\^n/.test(text)) return false;
  if (baseVariables(text).replace(/n/g, "") !== "") return false;
  const families = j7IntegerBases(text).map(j7PrimeFamily);
  if (families.length < 2 || families.some((family) => family == null)) return false;
  return new Set(families).size === 1;
}

/** \\frac{1}{...} times another factor. An exponent on the reciprocal itself does not count. */
function j7OuterReciprocalTimesPower(text: string): boolean {
  const head = /\\(?:d)?frac\{1\}\{/.exec(text);
  if (!head) return false;
  let depth = 1;
  let end = head.index + head[0].length;
  for (; end < text.length && depth > 0; end += 1) {
    if (text[end] === "{") depth += 1;
    else if (text[end] === "}") depth -= 1;
  }
  if (depth !== 0) return false;
  let rest = (text.slice(0, head.index) + text.slice(end)).replace(/\\left|\\right/g, "");
  rest = rest.replace(/[()]/g, "");
  rest = rest.replace(/\\?\^\{-?[^{}]*\}/g, "").replace(/\\?\^-?\d+/g, "");
  return /[0-9a-zα-ω·]|\\cdot|\\times/u.test(rest);
}

function skillsJ8(stem: string): string[] {
  const lower = stem.toLowerCase();
  const thenAt = lower.lastIndexOf("then");
  const tail = thenAt >= 0 ? stem.slice(thenAt) : stem;
  if (tail.includes(":")) return ["ID2"];
  return ["ID1"];
}

const J9_VAR = "a-zα-ωℓ";

type J9Factor = { v: string; power: number };

type J9Term = { coeff: number; factors: J9Factor[] };

function j9Expression(stem: string): string {
  return plainMath(stem).replace(/[.=]+$/u, "");
}

function parseJ9Factor(token: string): J9Factor | null {
  const match = new RegExp(`^([${J9_VAR}])(?:\\^(\\d+))?$`, "u").exec(token);
  if (!match) return null;
  const power = match[2] ? Number(match[2]) : 1;
  if (!Number.isInteger(power) || power < 1) return null;
  return { v: match[1], power };
}

function parseJ9Term(raw: string, sign: number): J9Term | null {
  if (/^\d+$/u.test(raw)) {
    const coeff = sign * Number(raw);
    return coeff === 0 ? null : { coeff, factors: [] };
  }
  const match = new RegExp(
    `^(\\d+)?([${J9_VAR}](?:\\^\\d+)?)([${J9_VAR}](?:\\^\\d+)?)?$`,
    "u",
  ).exec(raw);
  if (!match) return null;
  const magnitude = match[1] ? Number(match[1]) : 1;
  if (!Number.isInteger(magnitude) || magnitude <= 0) return null;
  const factors = [match[2], match[3]]
    .filter((token): token is string => Boolean(token))
    .map(parseJ9Factor);
  if (factors.some((factor) => factor == null)) return null;
  return { coeff: sign * magnitude, factors: factors as J9Factor[] };
}

/** Sum of terms, or null when the stem is not a plain polynomial. */
function parseJ9Polynomial(text: string): J9Term[] | null {
  const body = text.replace(/·/g, "");
  if (!body || /[()=]/u.test(body)) return null;
  const parts = [...body.matchAll(/(^|[+-])([^+-]+)/gu)];
  if (parts.length === 0 || parts.map((part) => part[0]).join("") !== body) return null;
  const terms: J9Term[] = [];
  for (const part of parts) {
    const term = parseJ9Term(part[2], part[1] === "-" ? -1 : 1);
    if (!term) return null;
    terms.push(term);
  }
  return terms;
}

function j9Degree(term: J9Term): number {
  return term.factors.reduce((sum, factor) => sum + factor.power, 0);
}

function j9Square(term: J9Term): boolean {
  return term.factors.length === 1 && term.factors[0].power === 2;
}

function j9Linear(term: J9Term): boolean {
  return term.factors.length === 1 && term.factors[0].power === 1;
}

function j9Constant(term: J9Term): boolean {
  return term.factors.length === 0;
}

function j9Cross(term: J9Term): boolean {
  return term.factors.length === 2 && term.factors.every((factor) => factor.power === 1);
}

function perfectSquare(value: number): boolean {
  if (value < 1) return false;
  const root = Math.round(Math.sqrt(value));
  return root * root === value;
}

/**
 * Difference of squares plus or minus linear terms, factored by grouping.
 * Square coefficients are perfect squares (1·v^2, 4k^2, …). A constant may
 * complete one square, as in a^2 − b^2 + 2b − 1.
 */
function isGroupingDiffSq(terms: readonly J9Term[]): boolean {
  const squares = terms.filter(j9Square);
  const linears = terms.filter(j9Linear);
  const constants = terms.filter(j9Constant);
  if (squares.length + linears.length + constants.length !== terms.length) return false;
  if (squares.length !== 2 || linears.length < 1) return false;
  const [first, second] = squares;
  if (first.factors[0].v === second.factors[0].v) return false;
  if (Math.sign(first.coeff) === Math.sign(second.coeff)) return false;
  if (!perfectSquare(Math.abs(first.coeff)) || !perfectSquare(Math.abs(second.coeff))) return false;
  const variables = new Set([first.factors[0].v, second.factors[0].v]);
  return linears.every((term) => variables.has(term.factors[0].v));
}

/** Quadratic cross term (xy, mn) together with a square and a linear term. */
function isQuadPlusLinear(terms: readonly J9Term[]): boolean {
  if (terms.some((term) => j9Degree(term) > 2)) return false;
  const squares = terms.filter(j9Square);
  const linears = terms.filter(j9Linear);
  const crosses = terms.filter(j9Cross);
  const constants = terms.filter(j9Constant);
  if (squares.length + linears.length + crosses.length + constants.length !== terms.length) return false;
  return squares.length >= 1 && linears.length >= 1 && crosses.length >= 1;
}

/** Two squares, or one square and a perfect-square constant, and nothing else. */
function isPureDiffSquares(terms: readonly J9Term[]): boolean {
  if (terms.length !== 2) return false;
  const squares = terms.filter(j9Square);
  if (squares.length === 2) {
    const [first, second] = squares;
    if (first.factors[0].v === second.factors[0].v) return false;
    if (Math.sign(first.coeff) === Math.sign(second.coeff)) return false;
    return perfectSquare(Math.abs(first.coeff)) && perfectSquare(Math.abs(second.coeff));
  }
  const square = terms.find(j9Square);
  const constant = terms.find(j9Constant);
  if (!square || !constant) return false;
  if (Math.sign(square.coeff) === Math.sign(constant.coeff)) return false;
  return perfectSquare(Math.abs(square.coeff)) && perfectSquare(Math.abs(constant.coeff));
}

function skillsJ9(stem: string): string[] {
  const text = j9Expression(stem);
  if (/\([^()]+\)\([^()]+\)[+-]/u.test(text)) return ["F5"];
  if (/\)\^2-|-\([^()]+\)\^2|\d\^2/u.test(text)) return ["F3"];
  if (text.startsWith("(") && text.includes(")(")) return ["F2"];
  const terms = parseJ9Polynomial(text);
  if (!terms) return [];
  if (isGroupingDiffSq(terms)) return ["F1"];
  if (isQuadPlusLinear(terms)) return ["F4"];
  if (isPureDiffSquares(terms)) return ["F3"];
  return [];
}

function askedVariable(stem: string): string | null {
  const thenAt = stem.toLowerCase().lastIndexOf("then");
  if (thenAt < 0) return null;
  const tail = compact(stem.slice(thenAt + 4));
  const named = tail.match(/\\(alpha|beta|gamma)/);
  if (named) {
    if (named[1] === "alpha") return "α";
    if (named[1] === "beta") return "β";
    return "γ";
  }
  return tail.match(/[a-zα-ω]/)?.[0] ?? null;
}

function equationHead(text: string): string {
  return text.split(/,then|then/i)[0] ?? text;
}

/** Integer, or one letter with an optional integer coefficient. Signs split terms. */
function isLinearSide(side: string): boolean {
  const parts = side.match(/[+-]?[^+-]+/g);
  if (!parts || parts.join("") !== side) return false;
  return parts.every((part) => /^[+-]?(?:\d+[a-zα-ω]|[a-zα-ω]|\d+)$/.test(part));
}

/** 5 − 3m = 2n: no fractions, no brackets, each term a number or one letter. */
function isPlainLinear(text: string): boolean {
  const head = equationHead(text).replace(/^If/i, "");
  if (/\\|[()^{}]/.test(head)) return false;
  if (!/^[0-9a-zα-ω+=-]+$/.test(head)) return false;
  const sides = head.split("=");
  if (sides.length !== 2 || sides.some((side) => side.length === 0)) return false;
  return sides.every(isLinearSide) && /[a-zα-ω]/.test(head);
}

function denominatorHolds(text: string, letter: string): boolean {
  return [...text.matchAll(/\\frac\{[^{}]*\}\{([^{}]*)\}/g)].some((match) => match[1].includes(letter));
}

/**
 * A fraction mixed with a plain number, and the asked letter sits in a
 * denominator. (a+4b)/(2a) = 2 + b/a is CS5. A pure fraction = fraction
 * stays CS4 or CS8.
 */
function cs5MixedFraction(stem: string, text: string): boolean {
  const asked = askedVariable(stem);
  if (!asked || !denominatorHolds(text, asked)) return false;
  const head = equationHead(text);
  if (/\\frac\{[^{}]*\}\{[^{}]*\}=\\frac\{/.test(head)) return false;
  return /=\d+[+-]\\frac\{/.test(head) || /\\frac\{[^{}]*\}\{[^{}]*\}[+-]\d/.test(head);
}

function skillsJ1(stem: string): string[] {
  const text = compact(stem);
  if (/\\frac\{[^{}+-]+\}\{[a-zα-ω]\}\+\\frac\{[^{}+-]+\}\{[a-zα-ω]\}=\d/.test(text)) {
    return ["CS7"];
  }
  const proportion = text.match(/\\frac\{([^{}]*)\}\{([^{}]*)\}=\\frac\{([^{}]*)\}\{([^{}]*)\}/);
  if (proportion) {
    const dens = [proportion[2], proportion[4]];
    if (dens.every((den) => /^(?:\d+|[a-zα-ω])$/.test(den))) return ["CS4"];
    if (dens.some((den) => /[+-]/.test(den))) return ["CS8"];
  }
  if (/^If(?:[a-zα-ω]|\\(?:alpha|beta|gamma))=/.test(text)) {
    const asked = askedVariable(stem);
    if (asked && denominatorHolds(text, asked)) return ["CS5"];
  }
  if (/[A-Z][a-z]=\(\d+[a-z]\+[A-Z]\)[A-Z]/.test(text)) return ["CS6"];
  if (/\d+\([a-z][+-]\d+[a-z]\)/.test(text)) return ["CS3"];
  if (/\d+\([a-zα-ω][+-]\d+\)/.test(text)) return ["CS3"];
  if (/[a-z]\([a-z][+-]\d+\)/.test(text)) return ["CS1"];
  if (/[a-zα-ω]\([^()]*[+-][^()]*\)/.test(text)) return ["CS1"];
  if (/\([^()]*[+-][^()]*\)\([^()]*[+-][^()]*\)/.test(text)) return ["CS1"];
  if (/\\frac\{\d+\+?\d*[a-z]\}\{[a-z]\}=\d/.test(text)) return ["CS2"];
  if (cs5MixedFraction(stem, text)) return ["CS5"];
  if (isPlainLinear(text)) return ["CS2"];
  return [];
}

function j2Prose(stem: string): string {
  return stem.toLowerCase().replace(/\s+/g, " ");
}

/** Significant figures named in the stem, not merely a decimal that could be either. */
function j2HasSf(prose: string): boolean {
  return /significant figures?|\bsig\.?\s*fig|\bs\.f\b/.test(prose);
}

function j2HasDp(prose: string): boolean {
  return /decimal places?|\bd\.p\b/.test(prose);
}

function j2HasNearest(prose: string): boolean {
  return /nearest integer/.test(prose);
}

/** `0.00…` only. `0.050`, `0.032`, and `0.076` have a single leading zero and stay RS3. */
function j2AwkwardLeadingZeros(stem: string): boolean {
  return /(?:^|[^0-9])0\.00/.test(compact(stem));
}

/**
 * A round-off statement contains "=". Option labels may follow it.
 * Range and inequality stems also contain "=" and are classified first.
 */
function j2RoundOffEquality(stem: string): boolean {
  return compact(stem).includes("=");
}

const J2_INEQ_OP = "(?:\\\\(?:leq|le|geq|ge)|<=|>=|<|>|≤|≥)";

/** `0.06557 < x < 0.06564`, including \\le and \\leq. */
function j2Inequality(stem: string): boolean {
  const text = compact(stem);
  const between = new RegExp(
    `\\d(?:\\.\\d+)?${J2_INEQ_OP}(?:\\\\[a-zA-Z]+|[a-zα-ω])${J2_INEQ_OP}\\d`,
  );
  return between.test(text);
}

function j2WhichTrue(prose: string): boolean {
  return /which of the following/.test(prose) || /which .+ is true/.test(prose);
}

function j2RoundedDown(prose: string): boolean {
  return /round(?:ed|ing)?[\s-]+down\b/.test(prose);
}

function j2RoundedUp(prose: string): boolean {
  return /round(?:ed|ing)?[\s-]+up\b/.test(prose);
}

function j2CorrectTo(prose: string): boolean {
  return /correct to|cor\. to/.test(prose);
}

function j2Range(prose: string): boolean {
  return /range of values|find the range|\brange\b/.test(prose);
}

/**
 * RS tags a J2 stem actually shows.
 * An inequality / range question is returned before the round-off reading,
 * so "correct to 3 significant figures, find the range" stays RS5.
 * A bare `value =` is the mixed-statement item (RS3): the s.f. and d.p.
 * labels live on the options. `0.00…` is also RS8. j2PrimaryTag picks one.
 */
function skillsJ2(stem: string): string[] {
  const prose = j2Prose(stem);
  const down = j2RoundedDown(prose);
  const up = j2RoundedUp(prose);
  const range = j2Range(prose);
  const correct = j2CorrectTo(prose);
  const tags: string[] = [];
  if (j2Inequality(stem) && j2WhichTrue(prose)) tags.push("RS4");
  if (down) tags.push("RS6");
  if (up) tags.push("RS7");
  if ((correct && range) || (range && (down || up))) tags.push("RS5");
  if (tags.length > 0) return tags;
  if (!j2RoundOffEquality(stem)) return [];

  const sf = j2HasSf(prose);
  const dp = j2HasDp(prose);
  const nearest = j2HasNearest(prose);
  const pureSf = sf && !dp && !nearest;
  const pureDp = dp && !sf && !nearest;
  if (pureSf) tags.push("RS1");
  else if (pureDp) tags.push("RS2");
  else {
    if (sf) tags.push("RS1");
    if (dp) tags.push("RS2");
    tags.push("RS3");
  }
  // Soft dual. Awkward leading zeros stay on the pedigree beside the other RO tag.
  if (j2AwkwardLeadingZeros(stem)) tags.push("RS8");
  return tags;
}

function skillsJ11(stem: string): string[] {
  const prose = stem.toLowerCase().replace(/\s+/g, " ");
  if (prose.includes("km/h") || prose.includes("travels from town")) return ["SE7"];
  if (prose.includes("sum of two") && prose.includes("product")) return ["SE6"];
  if (prose.includes("ticket")) return ["SE5"];
  if (prose.includes("times as many")) return ["SE4"];
  if (prose.includes("ratio") && prose.includes("total")) return ["SE3"];
  if (prose.includes("%") && (prose.includes("more than") || prose.includes("less than"))) {
    return ["SE2"];
  }
  if (prose.includes("price of") || prose.includes("cost of")) return ["SE1"];
  const head = compact(stem).split(/then/i)[0] ?? "";
  const equals = head.split("=").length - 1;
  if (equals >= 2) return ["SE1"];
  if (equals >= 1 && /(^|[^a-zα-ω])and([^a-zα-ω]|$)/.test(head)) return ["SE1"];
  return [];
}

/** Two generated items for each wrong J1, J2, J7, J9, J11, or C11 bank question. */
export const DRILLS_PER_MISS = 2;

const J11_SKILLS = ["SE1", "SE2", "SE3", "SE4", "SE5", "SE6", "SE7"] as const;

export type MissTarget = {
  tpls: string[];
  /** Direct `skillsForStem` hit, or a coarser WQG Choose bucket. */
  via: "skill" | "bucket";
};

export type J11MissTarget = MissTarget;

const J9_SKILLS = ["F1", "F2", "F3", "F4", "F5"] as const;

/**
 * F tags for one J9 bank stem.
 * A `skillsForStem` hit is that tpl. With no F tag, a WQG Choose bucket may
 * still apply: QL → F1|F4, DS → F3, EX → F2|F5.
 * A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new F tag for them.
 */
export function j9MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("J9", stem).filter((tpl) =>
    (J9_SKILLS as readonly string[]).includes(tpl),
  );
  if (skills.length > 0) return { tpls: skills, via: "skill" };
  const bucket = j9ChooseBucket(stem);
  if (!bucket) return null;
  return { tpls: bucket, via: "bucket" };
}

function j9ChooseBucket(stem: string): string[] | null {
  const text = j9Expression(stem);
  if (/\)\(/u.test(text)) return ["F2", "F5"];
  const terms = parseJ9Polynomial(text);
  if (terms && isLooseDiffSquares(terms)) return ["F3"];
  if (terms && isJ9FactorPoly(terms)) return ["F1", "F4"];
  if (/\bexpand\b/iu.test(stem) && text.includes("(")) return ["F2", "F5"];
  return null;
}

/** Square versus a constant, or two variable squares, when the strict F3 tag missed. */
function isLooseDiffSquares(terms: readonly J9Term[]): boolean {
  if (terms.length !== 2) return false;
  const squares = terms.filter(j9Square);
  if (squares.length === 2) {
    if (squares[0].factors[0].v === squares[1].factors[0].v) return false;
    return Math.sign(squares[0].coeff) !== Math.sign(squares[1].coeff);
  }
  const square = terms.find(j9Square);
  const constant = terms.find(j9Constant);
  if (!square || !constant) return false;
  return Math.sign(square.coeff) !== Math.sign(constant.coeff);
}

/**
 * A polynomial to factor that is not a clean F1 or F4.
 * QL covers a quadratic with a linear or cross term, and grouping of
 * products such as hℓ − kℓ + hm − km.
 */
function isJ9FactorPoly(terms: readonly J9Term[]): boolean {
  if (terms.length < 2 || terms.some((term) => j9Degree(term) > 2)) return false;
  if (Math.max(...terms.map(j9Degree)) < 2) return false;
  if (terms.filter(j9Cross).length >= 2) return true;
  return terms.some(j9Square) && (terms.some(j9Linear) || terms.some(j9Cross));
}

/**
 * SE tags for one J11 bank stem.
 * A `skillsForStem` hit is that tpl. With no SE tag, a WQG Choose bucket
 * may still apply: Prices/%% → SE1|SE2, story (ratio, transfer, tickets)
 * → SE3|SE4|SE5, other equation or two-leg speed wording → SE6|SE7.
 * A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new SE tag for them.
 */
export function j11MissTarget(stem: string): J11MissTarget | null {
  const skills = skillsForStem("J11", stem).filter((tpl) =>
    (J11_SKILLS as readonly string[]).includes(tpl),
  );
  if (skills.length > 0) return { tpls: skills, via: "skill" };
  const bucket = j11ChooseBucket(stem);
  if (!bucket) return null;
  return { tpls: bucket, via: "bucket" };
}

const J1_SKILLS = ["CS1", "CS2", "CS3", "CS4", "CS5", "CS6", "CS7", "CS8"] as const;

/**
 * CS tags for one J1 bank stem.
 * A `skillsForStem` hit is that tpl. With no CS tag, a WQG Choose bucket
 * may still apply: CF cross / proportion → CS4|CS8, BR brackets / expand
 * → CS1|CS3, FR formula / fractions → CS5|CS6|CS7, LN linear rearrange
 * → CS2. Easy before Medium before Hard inside the bucket.
 * A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new CS tag for them.
 */
export function j1MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("J1", stem).filter((tpl) =>
    (J1_SKILLS as readonly string[]).includes(tpl),
  );
  if (skills.length > 0) return { tpls: skills, via: "skill" };
  const bucket = j1ChooseBucket(stem);
  if (!bucket) return null;
  return { tpls: bucket, via: "bucket" };
}

function j1ChooseBucket(stem: string): string[] | null {
  const text = compact(stem);
  const head = equationHead(text).replace(/^If/i, "");
  if (/\\frac\{[^{}]*\}\{[^{}]*\}=\\frac\{/.test(head)) return ["CS4", "CS8"];
  if (j1FormulaFraction(text, head)) return ["CS5", "CS6", "CS7"];
  if (!/\\frac/.test(head) && /\([^()]*[+-][^()]*\)/.test(head)) return ["CS1", "CS3"];
  if (j1LooseLinear(head)) return ["CS2"];
  return null;
}

/** Sum of fractions, a formula already solved, a capital formula, or a sum in a denominator. */
function j1FormulaFraction(text: string, head: string): boolean {
  if (/\\frac\{[^{}]*\}\{[^{}]*\}[+-]\\frac\{/.test(head)) return true;
  if (/^If(?:[a-zα-ω]|\\(?:alpha|beta|gamma))=/i.test(text) && /\\frac/.test(head)) return true;
  if (/[A-Z][a-zα-ω]=/.test(head)) return true;
  return /\\frac\{[^{}]*\}\{[^{}]*[+-][^{}]*\}/.test(head);
}

/**
 * Linear rearrange that missed the CS2 skill: one fraction over a letter or
 * integer equal to a linear side, or a plain degree-1 equation.
 */
function j1LooseLinear(head: string): boolean {
  const fraction = head.match(/^\\frac\{([^{}]+)\}\{([^{}]+)\}=(.+)$/);
  if (fraction) {
    const num = fraction[1];
    const den = fraction[2];
    const rhs = fraction[3];
    if (/\\frac|[()]/.test(num + den + rhs)) return false;
    if (!/^(?:\d+|[a-zα-ω])$/.test(den)) return false;
    return isLinearSide(num) && isLinearSide(rhs);
  }
  if (/\\frac|[()^{}]/.test(head)) return false;
  if (!/^[0-9a-zα-ω+=-]+$/.test(head)) return false;
  const sides = head.split("=");
  if (sides.length !== 2 || sides.some((side) => side.length === 0)) return false;
  return sides.every(isLinearSide) && /[a-zα-ω]/.test(head);
}

const J7_SKILLS = ["I1", "I2", "I3", "I4", "I5", "I6"] as const;

/**
 * I tags for one J7 bank stem.
 * A `skillsForStem` hit drills the primary tpl. A soft dual keeps the other
 * tag on the pedigree. Same-base with parameter n prefers I4 over I1. An
 * outer reciprocal × power prefers I6 over I3. A negative index prefers I3
 * over I2 only. With no I tag, a WQG Choose bucket may
 * still apply: PQN → I1|I2|I3, I4 same-base with n → I4, DBR → I5|I6.
 * Easy before Medium before Hard inside the bucket.
 * A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new I tag for them.
 */
export function j7MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("J7", stem).filter((tpl) =>
    (J7_SKILLS as readonly string[]).includes(tpl),
  );
  if (skills.length > 0) return { tpls: [j7PrimaryTag(stem, skills)], via: "skill" };
  const bucket = j7ChooseBucket(stem);
  if (!bucket) return null;
  return { tpls: bucket, via: "bucket" };
}

/**
 * One drill tag from a soft dual.
 * I4 beats I1 when the stem is same-base with parameter n.
 * I6 beats I3 when the outer move is reciprocal × power.
 * I3 beats I2 only. It does not beat I4.
 */
function j7PrimaryTag(stem: string, skills: readonly string[]): string {
  if (skills.includes("I6") && skills.includes("I3")) return "I6";
  if (skills.includes("I4") && skills.includes("I1")) return "I4";
  if (skills.includes("I4") && skills.includes("I3") && j7SameBaseParamN(compact(stem))) return "I4";
  if (skills.includes("I3") && skills.includes("I2")) return "I3";
  return skills[0];
}

/**
 * PQN is a product, a letter quotient, or a negative index the skill missed.
 * I4 is powers of one prime whose only letter is the exponent n.
 * DBR is different integer bases, or a reciprocal of a power times a power.
 */
function j7ChooseBucket(stem: string): string[] | null {
  const text = compact(stem);
  if (!/\^/.test(text)) return null;
  if (/\^-/.test(text)) return ["I1", "I2", "I3"];
  if (isJ7ReciprocalTimesPower(text)) return ["I5", "I6"];
  if (isJ7SameBaseN(text)) return ["I4"];
  if (isJ7DifferentBases(text)) return ["I5", "I6"];
  if (isJ7ProductOrQuotient(text)) return ["I1", "I2", "I3"];
  return null;
}

function j7HasJoin(text: string): boolean {
  return /\/|\\div|\\frac|·|\\cdot|\\times/.test(text);
}

function j7OnlyExponentN(text: string): boolean {
  const letters = baseVariables(text);
  return letters.length > 0 && /^n+$/u.test(letters);
}

/** Drop exponents so coefficients inside them are not read as bases. */
function j7WithoutExponents(text: string): string {
  let body = text;
  for (let i = 0; i < 8; i += 1) {
    const next = body.replace(/\\?\^\{[^{}]*\}/g, "");
    if (next === body) break;
    body = next;
  }
  return body.replace(/\\?\^[a-z0-9+-]+/gi, "");
}

function j7IntegerBases(text: string): number[] {
  return [...j7WithoutExponents(text).matchAll(/\d+/g)]
    .map((match) => Number(match[0]))
    .filter((value) => value > 1);
}

/** 8 and 4 are family 2. 9 and 3 are family 3. 6 and 12 are not one family. */
function j7PrimeFamily(value: number): number | null {
  if (value <= 1) return null;
  let rest = value;
  let family = 0;
  for (const prime of [2, 3, 5, 7]) {
    if (rest % prime !== 0) continue;
    while (rest % prime === 0) rest = Math.floor(rest / prime);
    if (family === 0) family = prime;
    else return null;
  }
  if (rest !== 1 || family === 0) return null;
  return family;
}

function isJ7SameBaseN(text: string): boolean {
  if (!j7OnlyExponentN(text) || !j7HasJoin(text)) return false;
  const families = j7IntegerBases(text).map(j7PrimeFamily);
  if (families.length < 2 || families.some((family) => family == null)) return false;
  return new Set(families).size === 1;
}

function isJ7DifferentBases(text: string): boolean {
  if (!j7OnlyExponentN(text) || !j7HasJoin(text)) return false;
  const bases = j7IntegerBases(text);
  if (bases.length < 2) return false;
  const families = bases.map(j7PrimeFamily);
  if (families.every((family) => family != null) && new Set(families).size === 1) return false;
  return true;
}

/** 1/ or 1\div in front of a power. A braced \\frac{1} is already the I6 skill. */
function isJ7ReciprocalTimesPower(text: string): boolean {
  return /(?:^|[^0-9])1(?:\/|\\div)/.test(text);
}

function isJ7ProductOrQuotient(text: string): boolean {
  if (baseVariables(text).length === 0) return false;
  if (/·|\\cdot|\\times|\/|\\div|\\frac/.test(text)) return true;
  return /\(\d*[a-zα-ω][^()]*\)\^\{?-?\d+\}?[a-zα-ω(]/u.test(text);
}

function j11ChooseBucket(stem: string): string[] | null {
  const prose = stem.toLowerCase().replace(/\s+/g, " ");
  if (/price|cost|\$|%|percent/.test(prose)) return ["SE1", "SE2"];
  if (/ratio|times as many|\bgives?\b|\bgave\b|transfer|ticket/.test(prose)) {
    return ["SE3", "SE4", "SE5"];
  }
  if (/km\/h|\bspeed\b|travels|sum of two|product|equation|=/.test(prose)) {
    return ["SE6", "SE7"];
  }
  return null;
}

export type PlannedMiss = {
  bankId: string;
  paperNumber: number;
  stem: string;
};

export type PlannedRepair = {
  bankId: string;
  paperNumber: number;
  ids: string[];
  tpls: string[];
};

export type MissPlan = {
  repairs: PlannedRepair[];
  unmatched: { bankId: string; paperNumber: number }[];
  focus: string[];
};

/**
 * One remedial pair per miss, in paper order.
 * Each pair is two items from that miss's tpl or Choose bucket, easier
 * bands first, and the two stems differ. Ids and stems already used in
 * this set are not used again. A miss with no target, or a target the pool
 * cannot fill, is unmatched: those two slots are skipped.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new tag, and do not draw the slots
 * from the rest of the pool.
 */
export function planMappedMisses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  targetFor: (stem: string) => MissTarget | null,
  random: () => number = Math.random,
): MissPlan {
  const repairs: PlannedRepair[] = [];
  const unmatched: { bankId: string; paperNumber: number }[] = [];
  const focus: string[] = [];
  const avoid = new Set<string>();
  for (const miss of misses) {
    const target = targetFor(miss.stem);
    const picked = target ? pickMapped(pool, target.tpls, avoid, DRILLS_PER_MISS, random) : [];
    if (!target || picked.length < DRILLS_PER_MISS) {
      unmatched.push({ bankId: miss.bankId, paperNumber: miss.paperNumber });
      continue;
    }
    for (const item of picked) {
      avoid.add(item.id);
      avoid.add(item.stem);
    }
    for (const tpl of target.tpls) {
      if (!focus.includes(tpl)) focus.push(tpl);
    }
    repairs.push({
      bankId: miss.bankId,
      paperNumber: miss.paperNumber,
      ids: picked.map((item) => item.id),
      tpls: target.tpls,
    });
  }
  return { repairs, unmatched, focus };
}

/** J9 remedial pairs. See {@link planMappedMisses}. */
export function planJ9Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j9MissTarget, random);
}

/** J11 remedial pairs. See {@link planMappedMisses}. */
export function planJ11Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j11MissTarget, random);
}

/** J1 remedial pairs. See {@link planMappedMisses}. */
export function planJ1Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j1MissTarget, random);
}

/** J7 remedial pairs. See {@link planMappedMisses}. */
export function planJ7Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j7MissTarget, random);
}

const J2_SKILLS = ["RS1", "RS2", "RS3", "RS4", "RS5", "RS6", "RS7", "RS8"] as const;

/**
 * RS tags for one J2 bank stem.
 * A `skillsForStem` hit drills the primary tpl. A soft dual keeps the other
 * tag on the pedigree. Awkward leading zeros `0.00…` prefer RS8 over RS3
 * and the other round-off tags. Mixed s.f./d.p., including a nearest-integer
 * label, prefers RS3 over RS1 and RS2. Round-down prefers RS6 over RS5.
 * Round-up prefers RS7 over RS5. An inequality prefers RS4 over the other
 * range tags. With no RS tag, a WQG Choose bucket may still apply:
 * RO → RS1|RS2|RS3|RS8, IR → RS4|RS5|RS6|RS7. RO is the easier bucket
 * when a stem could sit in both. Easy before Medium before Hard inside
 * the bucket.
 * A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new RS tag for them.
 */
export function j2MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("J2", stem).filter((tpl) =>
    (J2_SKILLS as readonly string[]).includes(tpl),
  );
  if (skills.length > 0) return { tpls: [j2PrimaryTag(skills)], via: "skill" };
  const bucket = j2ChooseBucket(stem);
  if (!bucket) return null;
  return { tpls: bucket, via: "bucket" };
}

/**
 * One drill tag from a soft dual.
 * RS8 beats every other round-off tag, including RS3.
 * RS4 beats the other inequality / range tags.
 * RS6 and RS7 beat RS5. RS3 beats RS1 and RS2.
 */
function j2PrimaryTag(skills: readonly string[]): string {
  if (skills.includes("RS8")) return "RS8";
  if (skills.includes("RS4")) return "RS4";
  if (skills.includes("RS6")) return "RS6";
  if (skills.includes("RS7")) return "RS7";
  if (skills.includes("RS3")) return "RS3";
  return skills[0];
}

/**
 * RO is a round-off the skill missed. IR is an inequality or a range the
 * skill missed. When both could apply, RO is the easier Choose bucket.
 */
function j2ChooseBucket(stem: string): string[] | null {
  const prose = j2Prose(stem);
  const roundOff =
    /\bround(?:ing|ed| off|-off)?\b|significant figures?|sig\.?\s*fig|decimal places?|\bs\.f\b|\bd\.p\b|nearest integer/.test(
      prose,
    );
  const inequalityRange = j2Inequality(stem) || /\brange\b/.test(prose);
  if (roundOff) return ["RS1", "RS2", "RS3", "RS8"];
  if (inequalityRange) return ["RS4", "RS5", "RS6", "RS7"];
  return null;
}

/** J2 remedial pairs. See {@link planMappedMisses}. */
export function planJ2Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j2MissTarget, random);
}

/**
 * J18 figure-pattern miss target. DP is a constant add ("adding N dots"),
 * DV is an add expressed in n ("adding n / 2n / 2n + c dots"). A stem that
 * does not name a figure pattern (a SQ sequence) returns null and is skipped;
 * no SQ remirror is invented.
 */
export function j18MissTarget(stem: string): MissTarget | null {
  const add = /adding\s+([^.]*?)\s*dots/i.exec(stem);
  if (!add) return null;
  const expr = add[1]
    .replace(/\\\(|\\\)/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, "");
  if (/^\d+$/.test(expr)) return { tpls: ["DP"], via: "skill" };
  if (/n/.test(expr)) return { tpls: ["DV"], via: "skill" };
  return null;
}

/** J18 remedial pairs. See {@link planMappedMisses}. */
export function planJ18Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j18MissTarget, random);
}

const C11_SKILLS = ["V1", "V2", "V3", "V4", "V5"] as const;

/**
 * Primary when a stem carries more than one V tag.
 * V2 is "must be constant". V4 is a %-change consequence. V3 beats V1 for
 * partly / k+variation / partial variation. V5 is I/II/III which-are-true.
 * V1 is what remains: plain evaluate-the-law.
 */
const C11_PRIMARY = ["V2", "V4", "V3", "V5", "V1"] as const;

/**
 * V tags for one C11 bank stem.
 * A `skillsForStem` hit drills the primary tpl. A soft dual keeps the other
 * tag on the pedigree. With no V tag, a WQG Choose bucket may still apply:
 * CT → V2, PC → V4, VL → V1|V3|V5. CT is easier than PC, and PC is easier
 * than VL. Inside VL, a softer partial, roman, or "when" cue picks one of
 * V1, V3, or V5. Easy before Medium before Hard inside the bucket.
 * A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new V tag for them.
 */
export function c11MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("C11", stem).filter((tpl) =>
    (C11_SKILLS as readonly string[]).includes(tpl),
  );
  if (skills.length > 0) return { tpls: [c11PrimaryTag(skills)], via: "skill" };
  const bucket = c11ChooseBucket(stem);
  if (!bucket) return null;
  return { tpls: bucket, via: "bucket" };
}

function c11PrimaryTag(skills: readonly string[]): string {
  for (const tag of C11_PRIMARY) {
    if (skills.includes(tag)) return tag;
  }
  return skills[0];
}

/** C11 remedial pairs. See {@link planMappedMisses}. */
export function planC11Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, c11MissTarget, random);
}

function c11Prose(stem: string): string {
  return stem.toLowerCase().replace(/\s+/g, " ");
}

function c11Varies(prose: string): boolean {
  return /\bvar(?:y|ies|ying|iations?)\b/.test(prose);
}

function c11HasPercent(prose: string): boolean {
  return /%|％|per\s*cent/.test(prose);
}

/** I. II. III. in the stem. "III." does not count as "II." or "I.". */
function c11HasRoman(stem: string): boolean {
  const text = stem.replace(/\s+/g, " ");
  const mark = (numeral: string) =>
    new RegExp(`(?:^|[^A-Za-z])${numeral}\\s*[.)]`).test(text);
  return mark("I") && mark("II") && mark("III");
}

function c11MustBeConstant(prose: string): boolean {
  return /must be (?:a )?constants?\b/.test(prose);
}

/** Increased or decreased, and the stem names a percent. */
function c11PercentConsequence(prose: string): boolean {
  return /\b(?:increased|decreased)\b/.test(prose) && c11HasPercent(prose);
}

/**
 * Partly, partial variation, one constant part plus one varying part, or k
 * plus a varying part (`y = k + …`).
 */
function c11Partial(prose: string): boolean {
  if (/\bpartly\b/.test(prose)) return true;
  if (/partial variation/.test(prose)) return true;
  if (/sum of two parts/.test(prose)) return true;
  if (/one part is a constant/.test(prose) && /other part varies/.test(prose)) return true;
  return /=\s*k\s*\+/.test(prose);
}

function c11WhichTrue(prose: string): boolean {
  return /which of the following (?:is|are) true/.test(prose);
}

/** Two supplied "when" values on a variation law. */
function c11Evaluate(prose: string): boolean {
  if (!c11Varies(prose) || !/=/.test(prose)) return false;
  const whens = prose.match(/\bwhen\b/g);
  return (whens?.length ?? 0) >= 2;
}

/**
 * V tags a C11 stem actually shows. Every hit stays on the pedigree.
 * c11PrimaryTag picks the drill.
 */
function skillsC11(stem: string): string[] {
  const prose = c11Prose(stem);
  const tags: string[] = [];
  if (c11MustBeConstant(prose)) tags.push("V2");
  if (c11PercentConsequence(prose)) tags.push("V4");
  if (c11Partial(prose)) tags.push("V3");
  if (c11WhichTrue(prose) && c11HasRoman(stem)) tags.push("V5");
  if (c11Evaluate(prose)) tags.push("V1");
  return tags;
}

/**
 * CT is a constant the skill missed. PC is a percent change the skill missed.
 * VL is a variation law the skill missed. CT, then PC, then VL.
 * VL is V1|V3|V5. A softer cue inside that family picks one tag.
 */
function c11ChooseBucket(stem: string): string[] | null {
  const prose = c11Prose(stem);
  if (/\bconstants?\b/.test(prose)) return ["V2"];
  if (c11HasPercent(prose) || /\b(?:increased|decreased)\b/.test(prose)) return ["V4"];
  if (c11Varies(prose)) return c11VlFamily(stem, prose);
  return null;
}

/**
 * One V1 / V3 / V5 tag when a VL stem still shows a soft cue.
 * No cue means the whole family. V3 beats V1. V5 is the roman cue.
 */
function c11VlFamily(stem: string, prose: string): string[] {
  const tags: string[] = [];
  if (/\bpartial\b/.test(prose) || /\btwo parts\b/.test(prose)) tags.push("V3");
  if (c11HasRoman(stem)) tags.push("V5");
  if (/\bwhen\b/.test(prose)) tags.push("V1");
  if (tags.length === 0) return ["V1", "V3", "V5"];
  return [c11PrimaryTag(tags)];
}

/* ------------------------------------------------------------------ */
/* C17 Inequalities in one unknown (I1–I6; NOT J7 Indices)            */
/* ------------------------------------------------------------------ */

/** The C17 Practice bag for one inequality tag. Null when not a C17 tag. */
function c17BagOf(tag: string): string | null {
  if (tag === "I3" || tag === "I5") return "A";
  if (tag === "I1" || tag === "I2" || tag === "I4") return "B";
  if (tag === "I6") return "C";
  return null;
}

/** Lowercased C17 stem with `\(` / `\)` delimiters dropped, whitespace collapsed. */
function c17Prose(stem: string): string {
  return stem
    .replace(/\\\(|\\\)/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * The part of a C17 stem between "solution of" / "compound inequality" and
 * the answer "is". Empty when the stem has neither phrasing.
 */
function c17Region(stem: string): string {
  const prose = c17Prose(stem);
  const sol = prose.indexOf("solution of");
  const comp = prose.indexOf("compound inequality");
  let start = -1;
  if (sol >= 0) start = sol + "solution of".length;
  else if (comp >= 0) start = comp + "compound inequality".length;
  if (start < 0) return "";
  let region = prose.slice(start).trim();
  const is = region.indexOf(" is");
  if (is >= 0) region = region.slice(0, is);
  return region.trim();
}

const C17_INEQ_OP = /\\leq|\\geq|\\le|\\ge|≤|≥|<|>/g;

/**
 * Chained / double reading of the compound region: two inequality operators
 * in one compound (three parts) with no "and" or "or". I3 when the middle
 * term is a constant (2014 `px < m < qx` form), I5 otherwise.
 */
function c17Chained(region: string): "I3" | "I5" | null {
  const parts = region.split(C17_INEQ_OP);
  if (parts.length - 1 < 2) return null;
  const middle = parts[1] ?? "";
  return /[a-zα-ω]/i.test(middle) ? "I5" : "I3";
}

/**
 * I tags a C17 stem actually shows. Soft duals stay on the pedigree:
 * - I4 least / greatest / smallest / largest integer satisfying
 * - I1 a compound AND of two inequalities ("The solution of … and …")
 * - I2 a compound OR of two inequalities ("The solution of … or …")
 * - I3 a chained inequality with a constant middle term
 * - I5 any other double / two-expression compound with no and/or
 * - I6 "range of (values of) k" and/or "for any" real x
 * The three bags are mutually exclusive: a stem that hits cues from two
 * bags is left unmatched rather than dumped into one.
 */
function skillsC17(stem: string): string[] {
  const prose = c17Prose(stem);
  const region = c17Region(stem);
  const tags: string[] = [];
  if (/\b(?:least|greatest|smallest|largest) integer\b/.test(prose)) tags.push("I4");
  if (/\brange of (?:values of )?k\b/.test(prose) || /for any (?:real(?: number)? )?x\b/.test(prose)) {
    tags.push("I6");
  }
  if (region) {
    if (/\band\b/.test(region)) tags.push("I1");
    else if (/\bor\b/.test(region)) tags.push("I2");
    else {
      const chained = c17Chained(region);
      if (chained) tags.push(chained);
    }
  }
  const bags = new Set(tags.map(c17BagOf).filter((bag): bag is string => bag != null));
  if (bags.size > 1) return [];
  return tags;
}

/**
 * I tags for one C17 bank stem, folded into one of the three locked Practice
 * bags at pick time (like J8, not C11's single primary tpl). I3 or I5 folds
 * into the double/chained bag; I1, I2, or I4 folds into the and/or/least-
 * integer bag; I6 is its own range-of-k bag. There is no Practice Choose
 * bucket. A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new I tag for them.
 */
export function c17MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("C17", stem);
  if (skills.includes("I3") || skills.includes("I5")) return { tpls: ["I3", "I5"], via: "skill" };
  if (skills.includes("I1") || skills.includes("I2") || skills.includes("I4")) {
    return { tpls: ["I1", "I2", "I4"], via: "skill" };
  }
  if (skills.includes("I6")) return { tpls: ["I6"], via: "skill" };
  return null;
}

/** C17 remedial pairs. See {@link planMappedMisses}. */
export function planC17Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, c17MissTarget, random);
}

/* ------------------------------------------------------------------ */
/* J16 Statistics (ST1–ST6; four locked bags, no Choose)              */
/* ------------------------------------------------------------------ */

/** Lowercased J16 stem with `\(` / `\)` delimiters dropped, whitespace collapsed. */
function j16Prose(stem: string): string {
  return stem
    .replace(/\\\(|\\\)/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** I. II. III. in the stem. "III." does not count as "II." or "I.". */
function j16HasRoman(stem: string): boolean {
  const text = stem.replace(/\s+/g, " ");
  const mark = (numeral: string) =>
    new RegExp(`(?:^|[^A-Za-z])${numeral}\\s*[.)]`).test(text);
  return mark("I") && mark("II") && mark("III");
}

/** The mean and the mode are given and the median is asked. */
function j16MeanModeToMedian(prose: string): boolean {
  return /mean/.test(prose) && /mode/.test(prose) && /median/.test(prose);
}

/** A combined mean of two counted groups, or the mean of a remaining group. */
function j16CombinedMean(prose: string): boolean {
  if (!/mean/.test(prose)) return false;
  if (/remaining/.test(prose)) return true;
  if (/of these/.test(prose)) return true;
  return /\d+\s+[a-z][a-z-]*(?:\s+[a-z][a-z-]*)*\s+and\s+\d+\s+[a-z][a-z-]*/.test(prose);
}

/** A stem-and-leaf median, or the median of an ordered list (a distribution). */
function j16StemLeafOrOrderedMedian(prose: string): boolean {
  if (/stem-and-leaf/.test(prose)) return true;
  return /median/.test(prose) && /distribution/.test(prose);
}

/**
 * The primary ST tag a J16 stem shows. The cue order keeps the four Practice
 * bags from colliding: pie first, then I/II/III statements about the mean /
 * median / mode, then a mean+mode → median read, then a combined or
 * remaining-group mean, then an ordered-list or stem-and-leaf median (ST1
 * over ST6), then a small-list mean / mode / range. A stem that matches none
 * of those returns [].
 */
function skillsJ16(stem: string): string[] {
  const prose = j16Prose(stem);
  if (/pie chart/i.test(prose)) return ["ST5"];
  if (j16HasRoman(stem) && /mean|median|mode/.test(prose)) return ["ST4"];
  if (j16MeanModeToMedian(prose)) return ["ST3"];
  if (j16CombinedMean(prose)) return ["ST2"];
  if (j16StemLeafOrOrderedMedian(prose)) return ["ST1"];
  if (/mean|mode|range/.test(prose)) return ["ST6"];
  return [];
}

/**
 * ST tags for one J16 bank stem, folded into one of the four locked Practice
 * bags at pick time (like C17, not C11's single primary tpl). ST1 or ST6
 * folds into the list bag; ST2 is its own combined / remaining bag; ST3 or
 * ST4 folds into the reasoning bag; ST5 is its own pie bag. There is no
 * Practice Choose bucket. A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new ST tag for them.
 */
export function j16MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("J16", stem);
  if (skills.includes("ST1") || skills.includes("ST6")) {
    return { tpls: ["ST1", "ST6"], via: "skill" };
  }
  if (skills.includes("ST2")) return { tpls: ["ST2"], via: "skill" };
  if (skills.includes("ST3") || skills.includes("ST4")) {
    return { tpls: ["ST3", "ST4"], via: "skill" };
  }
  if (skills.includes("ST5")) return { tpls: ["ST5"], via: "skill" };
  return null;
}

/** J16 remedial pairs. See {@link planMappedMisses}. */
export function planJ16Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j16MissTarget, random);
}

/* ------------------------------------------------------------------ */
/* C4 More about polynomials (F1–F4, H1–H4; three locked bags)        */
/* ------------------------------------------------------------------ */

/** Lowercased C4 stem with `\(` / `\)` delimiters dropped, whitespace collapsed. */
function c4Prose(stem: string): string {
  return stem
    .replace(/\\\(|\\\)/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * F / H tags a C4 stem actually shows. The cue order keeps the three Practice
 * bags from colliding: H4 (simplify a rational / cancel a common factor)
 * first, then the H.C.F. / L.C.M. family (H3 when both are named, H1 for
 * H.C.F. alone, H2 for L.C.M. alone), then the remainder / factor family (F4
 * a factor → evaluate at a related point, F2 find k, F3 divisible by one
 * linear + remainder by another, F1 a remainder with nothing else given).
 * A stem that matches none of those returns []. A rational-function add /
 * subtract (two fractions with no "Simplify") and a remainder by a quadratic
 * (x² − 1) are left unmatched: they are not F1–F4 or H1–H4.
 */
function skillsC4(stem: string): string[] {
  const prose = c4Prose(stem);
  if (/\bsimplify\b/.test(prose)) return ["H4"];
  if (/h\.c\.f\./.test(prose) && /l\.c\.m\./.test(prose)) return ["H3"];
  if (/h\.c\.f\./.test(prose)) return ["H1"];
  if (/l\.c\.m\./.test(prose)) return ["H2"];
  if (/is a factor of/.test(prose)) return ["F4"];
  if (/divisible by/.test(prose) && /\b(?:find|then)\s*k\b/.test(prose)) return ["F2"];
  if (
    /divisible by/.test(prose) &&
    /find the remainder when/.test(prose) &&
    !/the remainder is/.test(prose)
  ) {
    return ["F3"];
  }
  if (
    /divided by/.test(prose) &&
    /remainder/.test(prose) &&
    !/divisible by/.test(prose) &&
    !/\bfind\b/.test(prose)
  ) {
    return ["F1"];
  }
  return [];
}

/**
 * F / H tags for one C4 bank stem, folded into one of the three locked
 * Practice bags at pick time (like C17, not C11's single primary tpl). F1,
 * F2, F3, or F4 folds into the remainder / factor bag; H1, H2, or H3 folds
 * into the H.C.F. / L.C.M. bag; H4 is its own simplify-a-rational bag. There
 * is no Practice Choose bucket. A stem that matches none of those returns
 * null. Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new F or H tag for them.
 */
export function c4MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("C4", stem);
  if (skills.includes("F1") || skills.includes("F2") || skills.includes("F3") || skills.includes("F4")) {
    return { tpls: ["F1", "F2", "F3", "F4"], via: "skill" };
  }
  if (skills.includes("H1") || skills.includes("H2") || skills.includes("H3")) {
    return { tpls: ["H1", "H2", "H3"], via: "skill" };
  }
  if (skills.includes("H4")) return { tpls: ["H4"], via: "skill" };
  return null;
}

/** C4 remedial pairs. See {@link planMappedMisses}. */
export function planC4Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, c4MissTarget, random);
}

const J4_SKILLS = ["P1", "P2", "P3", "P4", "P5", "P6"] as const;

/**
 * Primary when a J4 stem carries more than one P tag.
 * P1 equal-SP two sales, P3 deposit / compounded / interest, P2 successive %
 * or length × width area, P5 cost / marked / discount / profit / buy→resell,
 * P6 relative salaries, P4 population / subgroup %. This order matches the
 * soft-dual table: P1 beats P2 and P5, P3 beats P2, P5 beats P6, and P4 is
 * its own bucket.
 */
const J4_PRIMARY = ["P1", "P3", "P2", "P5", "P6", "P4"] as const;

/**
 * P tags for one J4 bank stem.
 * A `skillsForStem` hit drills the primary tpl. A soft dual keeps the other
 * tag on the pedigree. With no P tag, a WQG Choose bucket may still apply:
 * TR → P1|P5|P6, CM → P3, SC → P2|P4. TR is the easier bucket, then CM, then
 * SC. Easy before Medium before Hard inside the bucket.
 * A stem that matches none of those returns null.
 * Teaching App will ask DSE Math Check + Weekly Question Generator for
 * unmatched stems. Do not invent a new P tag for them.
 */
export function j4MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("J4", stem).filter((tpl) =>
    (J4_SKILLS as readonly string[]).includes(tpl),
  );
  if (skills.length > 0) return { tpls: [j4PrimaryTag(skills)], via: "skill" };
  const bucket = j4ChooseBucket(stem);
  if (!bucket) return null;
  return { tpls: bucket, via: "bucket" };
}

function j4PrimaryTag(skills: readonly string[]): string {
  for (const tag of J4_PRIMARY) {
    if (skills.includes(tag)) return tag;
  }
  return skills[0];
}

/** J4 remedial pairs. See {@link planMappedMisses}. */
export function planJ4Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j4MissTarget, random);
}

/**
 * ID tags for one J8 bank stem: ID2 when the asked value is a ratio, else
 * ID1. An ID2 miss draws two items from the 70 ID2 pool items. An ID1 miss
 * draws two items from the 230 non-ratio items: pool ID1, ID3, and ID4 are
 * folded into one bag at pick time. There is no Practice Choose bucket for
 * J8, so this always returns a skill target.
 */
export function j8MissTarget(stem: string): MissTarget | null {
  const skills = skillsForStem("J8", stem);
  if (skills.includes("ID2")) return { tpls: ["ID2"], via: "skill" };
  return { tpls: ["ID1", "ID3", "ID4"], via: "skill" };
}

/** J8 remedial pairs. See {@link planMappedMisses}. */
export function planJ8Misses<T extends PoolItem>(
  misses: readonly PlannedMiss[],
  pool: readonly T[],
  random: () => number = Math.random,
): MissPlan {
  return planMappedMisses(misses, pool, j8MissTarget, random);
}

function j4Prose(stem: string): string {
  return stem.toLowerCase().replace(/\s+/g, " ");
}

function j4HasPercent(prose: string): boolean {
  return /%|％|per\s*cent/.test(prose);
}

/** Two sales at one selling price, one at a gain and one at a loss. */
function j4EqualSp(prose: string): boolean {
  return (
    /\b(?:sold|sells)\s+two\b/.test(prose) &&
    /\beach\b/.test(prose) &&
    /\b(?:gain|gains|gained)\b/.test(prose) &&
    /\b(?:los|loss|lose|loses|lost)\b/.test(prose)
  );
}

/** A deposit, a compounding, or an interest-rate stem. */
function j4Deposit(prose: string): boolean {
  return /\b(?:deposit|deposited|compound|compounded|interest\s+rate)\b/.test(prose);
}

/** Successive percentage change on one price (increased then decreased). */
function j4Successive(prose: string): boolean {
  return /\bthen\b/.test(prose) && /\b(?:increased|decreased)\b/.test(prose) && j4HasPercent(prose);
}

/** Length × width → area. */
function j4Area(prose: string): boolean {
  return /\brectangle\b/.test(prose) || (/\blength\b/.test(prose) && /\bwidth\b/.test(prose));
}

/** Cost, marked price, discount, profit, or a buy→resell chain. */
function j4Profit(prose: string): boolean {
  return /\b(?:cost|marked\s+price|discount|profit|selling\s+price|buys)\b/.test(prose);
}

/** Relative salaries. */
function j4Salary(prose: string): boolean {
  return /\bsalar(?:y|ies)\b/.test(prose);
}

/** Population / subgroup percentages. */
function j4Composition(prose: string): boolean {
  return /\b(?:students|employees|female|male|girls|boys|children|people)\b/.test(prose);
}

/**
 * P tags a J4 stem actually shows. Every hit stays on the pedigree.
 * j4PrimaryTag picks the drill.
 */
function skillsJ4(stem: string): string[] {
  const prose = j4Prose(stem);
  const tags: string[] = [];
  if (j4EqualSp(prose)) tags.push("P1");
  if (j4Deposit(prose)) tags.push("P3");
  if (j4Successive(prose) || j4Area(prose)) tags.push("P2");
  if (j4Profit(prose)) tags.push("P5");
  if (j4Salary(prose)) tags.push("P6");
  if (j4Composition(prose)) tags.push("P4");
  return tags;
}

/**
 * TR is cost / profit / salary / equal-SP the skill missed. CM is compound
 * interest the skill missed. SC is successive % / composition the skill
 * missed. TR is the easier bucket, then CM, then SC.
 */
function j4ChooseBucket(stem: string): string[] | null {
  const prose = j4Prose(stem);
  if (
    /price|profit|salary|cost|gain|loss|sold|sells|buys|marked|discount/.test(prose)
  ) {
    return ["P1", "P5", "P6"];
  }
  if (/interest|deposit|compound/.test(prose)) return ["P3"];
  if (
    /increase|decrease|successive|area|length|width|population|school|company|students|employees|female|male|girls|boys/.test(
      prose,
    )
  ) {
    return ["P2", "P4"];
  }
  return null;
}

/**
 * Draw up to `count` items whose tpl is in `preferred`.
 * Easier bands come first. Shuffle only inside a band.
 * `avoid` holds ids and stems already chosen for this remedial set.
 * A short result means those tpls cannot fill the draw. Callers that need
 * an exact pair treat that as unmatched and do not top up from other tpls.
 */
export function pickMapped<T extends PoolItem>(
  pool: readonly T[],
  preferred: readonly string[],
  avoid: ReadonlySet<string>,
  count: number,
  random: () => number = Math.random,
): T[] {
  const allowed = new Set(preferred);
  const fresh = pool.filter(
    (item) => allowed.has(item.tpl) && !avoid.has(item.id) && !avoid.has(item.stem),
  );
  const ordered = orderBucket(fresh, random);
  const chosen: T[] = [];
  const usedStems = new Set<string>();
  for (const item of ordered) {
    if (chosen.length >= count) break;
    if (usedStems.has(item.stem)) continue;
    usedStems.add(item.stem);
    chosen.push(item);
  }
  return chosen;
}

function skillsJ10(stem: string): string[] {
  const text = stem.toLowerCase().replace(/\s+/g, " ");
  if (!text.includes("map")) return [];
  if (text.includes("then the scale of the map")) return ["M1"];
  if (text.includes("then the actual area")) return ["M2"];
  if (text.includes("on the map is")) return ["M3"];
  return [];
}

function bandRank(item: PoolItem | null): number {
  if (!item) return 99;
  return BAND_RANK[item.difficulty ?? "unknown"];
}

function orderBucket<T extends PoolItem>(items: readonly T[], random: () => number): T[] {
  const groups = new Map<number, T[]>();
  for (const item of items) {
    const rank = bandRank(item);
    const bucket = groups.get(rank) ?? [];
    bucket.push(item);
    groups.set(rank, bucket);
  }
  return [...groups.keys()]
    .sort((left, right) => left - right)
    .flatMap((rank) => shuffle(groups.get(rank) ?? [], random));
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Draw up to `count` items.
 * `preferred` empty → every archetype is equal, then easier bands come first.
 * `avoid` holds ids and stems already shown in this drill session.
 * Avoidance is dropped only when the fresh pool cannot fill the drill.
 * Consecutive items share a tpl only when no other tpl is left.
 * A known difficulty breaks ties: Easy before Medium before unknown before Hard.
 */
export function pickFromPool<T extends PoolItem>(
  pool: readonly T[],
  preferred: readonly string[],
  avoid: ReadonlySet<string>,
  count: number,
  random: () => number = Math.random,
): T[] {
  const byTpl = new Map<string, T[]>();
  for (const item of pool) {
    const bucket = byTpl.get(item.tpl) ?? [];
    bucket.push(item);
    byTpl.set(item.tpl, bucket);
  }
  for (const [tpl, bucket] of byTpl) byTpl.set(tpl, orderBucket(bucket, random));
  const tpls = [...byTpl.keys()];
  const prefer = new Set(preferred.filter((tpl) => byTpl.has(tpl)));
  const usedStems = new Set<string>();

  function score(tpl: string, banTpl: string | null): number {
    const preferredHit = prefer.size === 0 || prefer.has(tpl);
    const banned = tpl === banTpl;
    if (preferredHit && !banned) return 0;
    if (!preferredHit && !banned) return 1;
    if (preferredHit && banned) return 2;
    return 3;
  }

  function eligibleIndex(bucket: T[], relaxed: boolean): number {
    return bucket.findIndex((item) => {
      if (usedStems.has(item.stem)) return false;
      if (relaxed) return true;
      return !avoid.has(item.id) && !avoid.has(item.stem);
    });
  }

  function peek(tpl: string, relaxed: boolean): T | null {
    const bucket = byTpl.get(tpl);
    if (!bucket) return null;
    const index = eligibleIndex(bucket, relaxed);
    return index < 0 ? null : bucket[index];
  }

  function pull(relaxed: boolean, banTpl: string | null): T | null {
    const order = shuffle(tpls, random).sort((a, b) => {
      const delta = score(a, banTpl) - score(b, banTpl);
      if (delta !== 0) return delta;
      return bandRank(peek(a, relaxed)) - bandRank(peek(b, relaxed));
    });
    for (const tpl of order) {
      const bucket = byTpl.get(tpl);
      if (!bucket) continue;
      const index = eligibleIndex(bucket, relaxed);
      if (index < 0) continue;
      const [item] = bucket.splice(index, 1);
      return item;
    }
    return null;
  }

  const chosen: T[] = [];
  let relaxed = false;
  while (chosen.length < count) {
    const banTpl = chosen.length > 0 ? chosen[chosen.length - 1].tpl : null;
    const next = pull(relaxed, banTpl);
    if (!next) {
      if (!relaxed) {
        relaxed = true;
        continue;
      }
      break;
    }
    usedStems.add(next.stem);
    chosen.push(next);
  }
  return chosen;
}
