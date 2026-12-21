import { effectiveAnnualRate } from "@/lib/finance/tvm";
import { num, pct } from "@/lib/problems/format";
import type { Lesson } from "../types";

// ---------- Credit card minimum due: what it really costs ----------

const rupees = (x: number) => `₹${num(x)}`;

// An illustrative card and balance, not any bank's terms.
const balance = 50_000;
const monthlyRate = 0.035;
const minShare = 0.05;
const minFloor = 200;
const fixedPayment = 5_000;

const ear = effectiveAnnualRate(monthlyRate * 12, 12);

type Payoff = { months: number; paid: number; interest: number };

/** Each month: interest is added to the balance, then a payment is made. No new spending. */
function payoff(payment: (statementBalance: number) => number): Payoff {
  let b = balance;
  let months = 0;
  let paid = 0;
  let interest = 0;
  while (b > 0.005 && months < 1200) {
    const i = b * monthlyRate;
    b += i;
    interest += i;
    const p = Math.min(b, payment(b));
    b -= p;
    paid += p;
    months++;
  }
  return { months, paid, interest };
}

const minimumOnly = payoff((b) => Math.max(minShare * b, minFloor));
const firstMinimum = Math.max(minShare * balance * (1 + monthlyRate), minFloor);
const keepFirstMinimum = payoff(() => firstMinimum);
const fixed = payoff(() => fixedPayment);
const fixedNper = Math.log(1 / (1 - (balance * monthlyRate) / fixedPayment)) / Math.log(1 + monthlyRate);
const firstInterest = balance * monthlyRate;
const years = (m: number) => num(m / 12, 1);

export const creditCardMinimumDue: Lesson = {
  slug: "credit-card-minimum-due-interest",
  title: "Credit card minimum due: what it really costs",
  summary: "What happens when you pay only the minimum amount due on a credit card: the effective annual rate behind a monthly charge, how long a balance takes to clear, the interest you pay, and a live sheet to plan your own payoff.",
  module: "credit",
  level: "Foundation",
  prerequisites: ["time-value-of-money"],
  outcomes: [
    "Convert a monthly card interest rate into an effective annual rate.",
    "Explain why paying only the minimum due keeps a balance alive for years.",
    "Calculate how many months a fixed monthly payment takes to clear a balance, with NPER.",
    "Compare the total interest paid under minimum-only, a fixed payment and paying in full.",
  ],
  hook: [
    `Your card statement shows ${rupees(balance)} outstanding and a "minimum amount due" of about ${rupees(firstMinimum)}. Paying the minimum keeps the account in good standing, so it feels like the responsible choice.`,
    `With the illustrative terms in this lesson (${pct(monthlyRate, 1)} interest a month, a minimum of ${pct(minShare, 0)} of the balance), paying only the minimum and never spending another rupee takes **${years(minimumOnly.months)} years** to clear the card and costs **${rupees(minimumOnly.interest)}** in interest, about ${num(minimumOnly.interest / balance, 1)}× the original balance. A fixed ${rupees(fixedPayment)} a month clears it in ${fixed.months} months for ${rupees(fixed.interest)}.`,
  ],
  sections: [
    {
      id: "monthly-rate",
      title: "A monthly rate is a big annual rate",
      blocks: [
        { kind: "p", text: `Cards usually quote interest per month. ${pct(monthlyRate, 1)} a month sounds small, but it compounds: unpaid interest is added to the balance and itself charged interest the next month.` },
        { kind: "formula", expr: "EAR = (1 + monthly rate)^12 − 1", terms: [["EAR", "Effective annual rate: what the balance actually grows by in a year"], ["monthly rate", "The rate charged each month on the balance carried"]] },
        { kind: "p", text: `At ${pct(monthlyRate, 1)} a month, the simple annual figure is ${pct(monthlyRate * 12, 0)}, but the effective annual rate is **${pct(ear, 1)}**. On ${rupees(balance)}, the first month alone adds ${rupees(firstInterest)} of interest.` },
        { kind: "callout", tone: "insight", title: "Compare it with your other borrowing", text: [
          `A home loan near 8–9% a year or a personal loan in the teens is far cheaper than ${pct(ear, 0)}. If you must carry a card balance for months, moving it to cheaper borrowing and paying that down is usually the better plan.`,
        ] },
      ],
    },
    {
      id: "minimum-due",
      title: "Why the minimum keeps the balance alive",
      blocks: [
        { kind: "p", text: `The minimum due here is ${pct(minShare, 0)} of the statement balance (at least ${rupees(minFloor)}). Interest takes ${pct(monthlyRate, 1)} of it each month, so most of a ${pct(minShare, 0)} payment goes to interest and only about ${pct(minShare - monthlyRate, 1)} of the balance is repaid. As the balance falls, the minimum falls with it, so repayment slows down further.` },
        { kind: "table", caption: `Clearing ${rupees(balance)} at ${pct(monthlyRate, 1)} a month, with no new spending`, head: ["How you pay", "Months to clear", "Total paid", "Total interest"], rows: [
          [`Only the minimum due (${pct(minShare, 0)}, at least ${rupees(minFloor)})`, `${minimumOnly.months} (${years(minimumOnly.months)} years)`, rupees(minimumOnly.paid), rupees(minimumOnly.interest)],
          [`The first month's minimum, ${rupees(firstMinimum)}, every month`, `${keepFirstMinimum.months}`, rupees(keepFirstMinimum.paid), rupees(keepFirstMinimum.interest)],
          [`A fixed ${rupees(fixedPayment)} a month`, `${fixed.months}`, rupees(fixed.paid), rupees(fixed.interest)],
          ["The full balance by the due date", "0", rupees(balance), "₹0"],
        ] },
        { kind: "p", text: `The second row is the useful trick: keep paying the amount of your first minimum, even as the minimum shrinks. The same ${rupees(firstMinimum)} that looked like "the minimum" clears the card in ${keepFirstMinimum.months} months instead of ${minimumOnly.months}.` },
        { kind: "callout", tone: "warning", title: "The real cost is often higher than this model", text: [
          "This lesson's model charges interest only on the balance you carry, with no new spending, no late fees and no tax on the interest. On many cards, carrying any balance also removes the interest-free period on new purchases and charges interest from the purchase date. GST may apply to interest and fees. Check your own card's terms; they can only make the numbers above worse.",
        ] },
      ],
    },
    {
      id: "in-excel",
      title: "Plan your own payoff",
      blocks: [
        { kind: "p", text: "NPER gives the number of months a fixed payment takes to clear a balance. A payment smaller than the first month's interest never clears it, and NPER returns an error." },
        { kind: "excel", title: "In Excel or Google Sheets", rows: [
          ["B5", "=(1+B2)^12-1", pct(ear, 1)],
          ["B6", "=NPER(B2,-B3,B1)", num(fixedNper, 1)],
        ] },
        { kind: "sheet", title: "How long will this card take to clear?", task: "Put in your balance, your card's monthly rate and what you can pay each month. Then press \"Try it yourself\" and rebuild the annual rate, the months and the interest.", rows: 8, cols: 2, widths: [320, 140],
          labels: {
            A1: "Balance (₹)", A2: "Interest rate per month", A3: "Payment per month (₹)",
            A5: "Effective annual rate", A6: "Months to clear", A7: "Total paid, approx. (₹)", A8: "Total interest, approx. (₹)",
          },
          inputs: { B1: String(balance), B2: String(monthlyRate), B3: String(fixedPayment) },
          formulas: { B5: "=(1+B2)^12-1", B6: "=NPER(B2,-B3,B1)", B7: "=B3*B6", B8: "=B7-B1" },
          fmt: { B1: "n0", B2: "pct2", B3: "n0", B5: "pct1", B6: "n1", B7: "n0", B8: "n0" } },
        { kind: "p", text: `NPER treats the last payment as a fraction of a month, so "total paid" is an approximation: ${num(fixedNper, 1)} months × ${rupees(fixedPayment)}. Paying month by month, the card clears with the ${fixed.months}th payment.` },
      ],
    },
  ],
  gap: [
    { theory: "Paying the minimum due is responsible.", practice: `It avoids late fees, but on these terms it takes ${years(minimumOnly.months)} years and ${rupees(minimumOnly.interest)} of interest to clear ${rupees(balance)}.` },
    { theory: `${pct(monthlyRate, 1)} a month is ${pct(monthlyRate * 12, 0)} a year.`, practice: `Compounded monthly it is ${pct(ear, 1)} a year.` },
    { theory: "A smaller payment just takes a little longer.", practice: `Halving the payment from ${rupees(fixedPayment)} to about ${rupees(firstMinimum)} more than doubles the months (${fixed.months} → ${keepFirstMinimum.months}) and multiplies the interest by ${num(keepFirstMinimum.interest / fixed.interest, 1)} (${rupees(fixed.interest)} → ${rupees(keepFirstMinimum.interest)}).` },
  ],
  mistakes: [
    "Reading a monthly rate as if it were an annual one.",
    "Paying only the minimum due and letting it shrink with the balance.",
    "Carrying a card balance while holding cash in a savings account earning far less.",
    "Ignoring that new purchases may also start accruing interest once a balance is carried.",
    "Forgetting fees and GST, which make the real cost higher than the simple model.",
  ],
  interview: [
    { q: "A card charges 3.5% a month. What is the annual cost?", a: `The effective annual rate is (1 + 0.035)^12 − 1 ≈ ${pct(ear, 1)}, not the ${pct(monthlyRate * 12, 0)} you get by multiplying by 12, because unpaid interest compounds monthly.` },
    { q: "Why does paying only the minimum take so long?", a: "Most of each minimum payment covers that month's interest, so only a small part reduces the balance. The minimum is a percentage of the balance, so as the balance falls the payment falls too, and repayment slows further." },
    { q: "How would you work out how long a fixed payment takes to clear a balance?", a: "Use NPER(monthly rate, −payment, balance). It solves the annuity equation for the number of periods. If the payment is below the first month's interest the balance never falls, and there is no answer." },
  ],
  quiz: [
    { q: "What is the effective annual rate of 3.5% a month?", options: [pct(monthlyRate * 12, 0), pct(ear, 1), pct(monthlyRate, 1), pct(ear * 2, 0)], answer: 1, why: `(1.035)^12 − 1 = ${pct(ear, 1)}.` },
    { q: `On ${rupees(balance)} at ${pct(monthlyRate, 1)} a month, what is the smallest fixed payment that ever clears the balance?`, options: [`Anything above ${rupees(firstInterest)}`, `Anything above ${rupees(minFloor)}`, `Exactly ${rupees(fixedPayment)}`, "Any payment at all"], answer: 0, why: `The first month's interest is ${rupees(firstInterest)}. A payment at or below it never reduces the balance.` },
    { q: "Which Excel function returns the number of months to pay off a balance with a fixed payment?", options: ["PMT", "RATE", "NPER", "FV"], answer: 2, why: "NPER(rate, payment, present value) solves for the number of periods." },
  ],
  apply: {
    problems: [],
    models: [],
    cases: [],
    tools: ["tvm"],
  },
  glossary: [
    { term: "Minimum amount due", definition: "The smallest payment a card issuer accepts by the due date to avoid a late fee. It is usually a small share of the balance, so paying only this leaves most of the balance, and its interest, in place." },
    { term: "Revolving balance", definition: "The part of a credit card bill carried into the next month instead of paid in full. Interest is charged on it." },
    { term: "Interest-free period", definition: "The time between a purchase and the payment due date during which a card charges no interest, as long as the full statement balance is paid by the due date." },
  ],
};
