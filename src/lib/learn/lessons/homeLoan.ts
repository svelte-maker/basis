import { amortizationSchedule, pmt } from "@/lib/finance/tvm";
import { num, pct } from "@/lib/problems/format";
import type { Lesson } from "../types";

// ---------- Home loan prepayment: reduce the EMI or the tenure? ----------

const rupees = (x: number) => `₹${num(x)}`;
const lakh = (x: number) => `₹${num(x / 1e5, 2)} lakh`;

// An illustrative loan, not any bank's offer.
const loan = 5_000_000;
const rate = 0.085;
const years = 20;
const r = rate / 12;
const n = years * 12;
const emi = pmt(r, n, loan);
const totalInterest = emi * n - loan;

// A one-off part-prepayment after five years.
const k = 60;
const prepay = 500_000;
const schedule = amortizationSchedule(loan, rate, years);
const balance = schedule[k - 1].balance;
const interestSoFar = schedule.slice(0, k).reduce((s, row) => s + row.interest, 0);
const newBalance = balance - prepay;
const monthsLeft = n - k;

/** Months to repay `bal` at payment `p` (Excel's NPER). */
const nper = (bal: number, p: number) => Math.log(1 / (1 - (r * bal) / p)) / Math.log(1 + r);

// Option 1: keep the EMI, finish sooner.
const tenureMonths = nper(newBalance, emi);
const monthsSaved = monthsLeft - tenureMonths;
const savedTenure = emi * monthsSaved - prepay;

// Option 2: keep the end date, pay a lower EMI.
const newEmi = pmt(r, monthsLeft, newBalance);
const emiCut = emi - newEmi;
const savedEmi = emiCut * monthsLeft - prepay;

// A steady extra ₹5,000 a month from the first EMI.
const extra = 5000;
const withExtra = amortizationSchedule(loan, rate, years, 12, extra);
const extraMonths = withExtra.length;
const extraInterest = withExtra.reduce((s, row) => s + row.interest, 0);
const extraSaved = totalInterest - extraInterest;

const repaidShare = Math.round(((loan - balance) / loan) * 100) / 100;
const yrs = (m: number) => num(m / 12, 1);

export const homeLoanPrepayment: Lesson = {
  slug: "home-loan-prepayment-emi-or-tenure",
  title: "Home loan prepayment: reduce the EMI or the tenure?",
  summary: "How a part-prepayment changes a home loan, why keeping the EMI and cutting the tenure saves far more interest than cutting the EMI, how to work both out in Excel, and what to weigh before prepaying at all.",
  module: "credit",
  level: "Foundation",
  prerequisites: ["time-value-of-money"],
  outcomes: [
    "Find a loan's outstanding balance at any point and the effect of a part-prepayment on it.",
    "Calculate the interest saved by reducing the tenure versus reducing the EMI, in Excel and by reasoning.",
    "Explain why early prepayments save more than later ones.",
    "Decide whether to prepay or invest by comparing the loan's effective rate with an investment's after-tax return.",
  ],
  hook: [
    `You have a ${lakh(loan)} home loan at ${pct(rate, 1)} for ${years} years. The EMI is ${rupees(emi)}, and over the full term you would pay ${lakh(totalInterest)} in interest, more than the loan itself. After five years you have ${lakh(prepay)} to spare and the bank asks: reduce the EMI, or reduce the tenure?`,
    `Same ${lakh(prepay)}, same loan. Cutting the tenure saves about **${lakh(savedTenure)}** of interest. Cutting the EMI saves **${lakh(savedEmi)}**. This lesson shows why, and when neither is the best use of the money. (The loan in this lesson is illustrative, not any bank's offer.)`,
  ],
  sections: [
    {
      id: "the-loan",
      title: "How an EMI loan works",
      blocks: [
        { kind: "p", text: "An EMI (equated monthly instalment) is a fixed payment that covers that month's interest on the outstanding balance and repays a little principal. Early on the balance is large, so most of the EMI is interest. As the balance falls, the principal share grows." },
        { kind: "formula", expr: "EMI = P × r × (1 + r)ⁿ ÷ [(1 + r)ⁿ − 1]", terms: [["P", "Loan amount"], ["r", "Monthly rate: the annual rate ÷ 12"], ["n", "Number of monthly instalments"]] },
        { kind: "table", caption: `${lakh(loan)} at ${pct(rate, 1)} for ${years} years`, head: ["", "Amount"], rows: [
          ["EMI", rupees(emi)],
          ["Total paid over the term", lakh(emi * n)],
          ["Total interest", lakh(totalInterest)],
          [`Interest paid in the first ${k / 12} years`, lakh(interestSoFar)],
          [`Balance still owed after ${k / 12} years`, lakh(balance)],
        ] },
        { kind: "p", text: `After ${k / 12} of the ${years} years you have paid ${lakh(interestSoFar)} in interest but repaid only ${lakh(loan - balance)} of principal. That is why prepaying early matters: every rupee of principal repaid now stops earning interest for the bank for all the remaining years.` },
      ],
    },
    {
      id: "two-options",
      title: "Reduce the tenure or the EMI",
      blocks: [
        { kind: "p", text: `You prepay ${lakh(prepay)} after month ${k}. The balance falls from ${lakh(balance)} to ${lakh(newBalance)}, with ${monthsLeft} months left on the original plan. The bank can recalculate the loan in one of two ways.` },
        { kind: "table", head: ["", "Keep the EMI, cut the tenure", "Keep the tenure, cut the EMI"], rows: [
          ["EMI", rupees(emi), rupees(newEmi)],
          ["Months left", `about ${num(tenureMonths, 0)}`, String(monthsLeft)],
          ["Loan ends", `about ${num(monthsSaved, 0)} months early`, "on the original date"],
          ["Interest saved", `about ${lakh(savedTenure)}`, lakh(savedEmi)],
        ] },
        { kind: "callout", tone: "insight", title: "Why the tenure option saves more", text: [
          `Cutting the EMI by ${rupees(emiCut)} keeps the loan running for all ${monthsLeft} months, so the remaining balance keeps earning interest for the whole term. Keeping the EMI at ${rupees(emi)} repays principal faster every month after the prepayment, so the balance, and the interest on it, falls much sooner.`,
        ] },
        { kind: "p", text: `A steady extra ${rupees(extra)} a month from the first EMI works the same way: the loan is repaid in ${extraMonths} months instead of ${n} (about ${yrs(n - extraMonths)} years sooner), saving ${lakh(extraSaved)} of interest.` },
      ],
    },
    {
      id: "in-excel",
      title: "Work it out in Excel",
      blocks: [
        { kind: "excel", title: "In Excel or Google Sheets", rows: [
          ["B7", "=PMT(8.5%/12, 240, -5000000)", rupees(emi)],
          ["B8", "=-FV(8.5%/12, 60, -B7, 5000000)", rupees(balance)],
          ["B12", "=NPER(8.5%/12, -B7, B8-500000)", `${num(tenureMonths, 1)} months`],
          ["B16", "=PMT(8.5%/12, 180, -(B8-500000))", rupees(newEmi)],
        ] },
        { kind: "p", text: "FV with the loan as a positive present value and the EMI as a negative payment returns the remaining balance as a negative number, hence the minus sign in front. NPER gives the months needed to clear the new balance at the old EMI." },
        { kind: "sheet", title: "Your own loan: tenure or EMI?", task: "Change the loan, rate, term, when you prepay and how much. Then press \"Try it yourself\" and rebuild the EMI, the balance and both options.", rows: 18, cols: 2, widths: [300, 140],
          labels: {
            A1: "Loan amount (₹)", A2: "Annual interest rate", A3: "Term (years)", A4: "Prepay after month", A5: "Prepayment (₹)",
            A7: "EMI (₹)", A8: "Balance before prepayment (₹)", A9: "Balance after prepayment (₹)", A10: "Months left on the original plan",
            A11: "Keep the EMI, cut the tenure", A12: "Months left", A13: "Months saved", A14: "Interest saved (₹)",
            A15: "Keep the tenure, cut the EMI", A16: "New EMI (₹)", A17: "EMI falls by (₹)", A18: "Interest saved (₹)",
          },
          heads: ["A11", "A15"],
          inputs: { B1: String(loan), B2: String(rate), B3: String(years), B4: String(k), B5: String(prepay) },
          formulas: {
            B7: "=PMT(B2/12,B3*12,-B1)", B8: "=-FV(B2/12,B4,-B7,B1)", B9: "=B8-B5", B10: "=B3*12-B4",
            B12: "=NPER(B2/12,-B7,B9)", B13: "=B10-B12", B14: "=B7*B13-B5",
            B16: "=PMT(B2/12,B10,-B9)", B17: "=B7-B16", B18: "=B17*B10-B5",
          },
          fmt: { B1: "n0", B2: "pct2", B3: "n0", B4: "n0", B5: "n0", B7: "n0", B8: "n0", B9: "n0", B10: "n0", B12: "n1", B13: "n1", B14: "n0", B16: "n0", B17: "n0", B18: "n0" } },
        { kind: "callout", tone: "warning", title: "Interest saved is approximate in the tenure option", text: [
          "EMI × months saved − prepayment treats the last instalment as a full EMI. In practice the final payment is smaller, so a bank's statement may differ slightly.",
        ] },
      ],
    },
    {
      id: "should-you-prepay",
      title: "Should you prepay at all?",
      blocks: [
        { kind: "p", text: "Prepaying earns you the loan's interest rate, risk-free: every rupee prepaid saves interest at that rate. The real question is whether the money can earn more elsewhere, after tax and risk." },
        { kind: "list", items: [
          "**Compare like with like.** If the interest is tax-deductible for you, the effective cost of the loan is lower than the headline rate. Compare that effective rate with the after-tax return you expect elsewhere.",
          "**Keep an emergency fund first.** Money prepaid into a loan is hard to get back. Six months of expenses in liquid savings usually comes before prepayment.",
          "**Check the terms.** Floating-rate home loans to individuals generally carry no prepayment charge in India, but fixed-rate loans and other loans may. Read the sanction letter.",
          "**Choose the tenure option unless cash flow is tight.** A lower EMI helps if your income is uncertain; otherwise keeping the EMI saves far more.",
        ] },
        { kind: "callout", tone: "desk", title: "How lenders handle it", text: [
          "When you part-prepay, many lenders reduce the tenure by default and keep the EMI unchanged. If you want the EMI cut instead, you usually have to ask for it in writing.",
        ] },
      ],
    },
  ],
  gap: [
    { theory: "A prepayment saves the same interest whichever way the loan is recast.", practice: `Not close. On this loan, ${lakh(prepay)} saves about ${lakh(savedTenure)} if the EMI stays the same, but only ${lakh(savedEmi)} if the EMI is cut.` },
    { theory: "A quarter of the way through the term, you've repaid a quarter of the loan.", practice: `After ${k / 12} of ${years} years, ${pct((loan - balance) / loan, 1)} of the principal has been repaid. Early EMIs are mostly interest.` },
    { theory: "Always prepay debt.", practice: "Only if the loan's effective after-tax rate beats what the money can safely earn elsewhere, and only after an emergency fund." },
  ],
  mistakes: [
    "Choosing to reduce the EMI by default when the cash flow could handle the old EMI.",
    "Waiting until late in the loan to prepay, when most of the interest has already been paid.",
    "Comparing the loan's headline rate with an investment's pre-tax return.",
    "Putting the emergency fund into a prepayment.",
    "Getting the signs wrong in Excel: the loan and the payments must have opposite signs in PMT, FV and NPER.",
  ],
  interview: [
    { q: "Why is most of an early EMI interest?", a: "Interest each month is the monthly rate times the outstanding balance. Early on the balance is close to the full loan, so interest takes most of a fixed EMI and little principal is repaid. As the balance falls, the interest share falls and the principal share rises." },
    { q: "Why does reducing the tenure save more interest than reducing the EMI?", a: "Keeping the EMI after a prepayment repays principal faster every month, so the balance and the interest on it fall sooner. Cutting the EMI stretches the smaller balance over the original term, so it stays outstanding, and accrues interest, for longer." },
    { q: "How would you decide between prepaying a home loan and investing?", a: "Compare the loan's effective after-tax rate, which is a guaranteed saving, with the expected after-tax return on the investment, adjusted for its risk. Keep an emergency fund and check prepayment charges first." },
  ],
  quiz: [
    { q: `A ${lakh(prepay)} prepayment after five years on this loan. Which saves more interest?`, options: ["Keeping the tenure and cutting the EMI", "Keeping the EMI and cutting the tenure", "They save the same", "It depends only on the bank"], answer: 1, why: `Keeping the EMI saves about ${lakh(savedTenure)}; cutting the EMI saves ${lakh(savedEmi)}. The faster the principal is repaid, the less interest accrues.` },
    { q: `After ${k / 12} years of a ${years}-year loan, roughly how much of the principal has been repaid?`, options: ["About 25%", `About ${pct(repaidShare, 0)}`, "About 50%", "About 5%"], answer: 1, why: `${lakh(loan - balance)} of ${lakh(loan)}, or ${pct((loan - balance) / loan, 1)}. Early EMIs are mostly interest.` },
    { q: "Which Excel function gives the number of months needed to clear a balance at a given EMI?", options: ["PMT", "FV", "NPER", "RATE"], answer: 2, why: "NPER(rate, payment, present value) returns the number of periods. PMT gives the payment, FV the future balance and RATE the interest rate." },
  ],
  apply: {
    problems: [],
    models: [],
    cases: [],
    tools: ["tvm"],
  },
  glossary: [
    { term: "EMI", definition: "Equated monthly instalment: the fixed monthly payment on a loan, covering that month's interest plus some principal." },
    { term: "Part-prepayment", definition: "Paying off part of a loan's principal ahead of schedule, after which the lender recalculates either the EMI or the tenure." },
    { term: "Loan tenure", definition: "The number of months or years over which a loan is repaid." },
    { term: "Outstanding balance", definition: "The principal still owed on a loan at a point in time. Each month's interest is charged on it." },
  ],
};
