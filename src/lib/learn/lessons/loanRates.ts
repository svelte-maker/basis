import { irr, pmt } from "@/lib/finance/tvm";
import { num, pct } from "@/lib/problems/format";
import type { Lesson } from "../types";

// ---------- Flat vs reducing-balance interest rates ----------

const rupees = (x: number) => `₹${num(x)}`;

/** The monthly reducing-balance rate at which `n` payments of `payment` repay `principal` (Excel's RATE), by bisection on PMT. */
function monthlyRate(n: number, payment: number, principal: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (pmt(mid, n, principal) < payment) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** A flat-rate loan: interest on the full principal for the whole term, spread evenly over the EMIs. */
function flatLoan(principal: number, flat: number, years: number) {
  const n = years * 12;
  const interest = principal * flat * years;
  const emi = (principal + interest) / n;
  const reducing = monthlyRate(n, emi, principal) * 12;
  return { n, interest, emi, reducing };
}

// An illustrative loan, not any lender's offer.
const loan = 500_000;
const flat = 0.1;
const years = 3;
const f = flatLoan(loan, flat, years);
const trueEmi = pmt(flat / 12, f.n, loan);
const trueInterest = trueEmi * f.n - loan;
const extraInterest = f.interest - trueInterest;

// The same flat rate over different terms, and different flat rates over the same term.
const byTerm = [1, 3, 5].map((y) => ({ y, ...flatLoan(loan, flat, y) }));
const byRate = [0.08, 0.1, 0.12].map((r) => ({ r, ...flatLoan(loan, r, years) }));
const multiples = [...byTerm, ...byRate].map((x) => x.reducing / ("r" in x ? x.r : flat));
const lowMultiple = Math.min(...multiples);
const highMultiple = Math.max(...multiples);

// Why: the average balance of a reducing loan is about half the original amount.
const schedule: number[] = [];
{
  let bal = loan;
  const r = f.reducing / 12;
  for (let t = 0; t < f.n; t++) {
    schedule.push(bal);
    bal = bal * (1 + r) - f.emi;
  }
}
const avgBalance = schedule.reduce((s, b) => s + b, 0) / schedule.length;
const avgShare = avgBalance / loan;

// A "no-cost EMI": the seller discounts the price by the bank's interest, but GST on interest and a fee remain.
const price = 60_000;
const months = 6;
const bankRate = 0.15;
const noCostEmi = price / months;
const rm = bankRate / 12;
const financed = (noCostEmi * (1 - Math.pow(1 + rm, -months))) / rm;
const discount = price - financed;
const gstRate = 0.18;
const fee = 199;
const feeWithGst = fee * (1 + gstRate);
const gstByMonth: number[] = [];
{
  let bal = financed;
  for (let t = 0; t < months; t++) {
    const interest = bal * rm;
    gstByMonth.push(interest * gstRate);
    bal = bal + interest - noCostEmi;
  }
}
const gstTotal = gstByMonth.reduce((s, g) => s + g, 0);
const extraCost = gstTotal + feeWithGst;
const buyerFlows = [price - feeWithGst, ...gstByMonth.map((g) => -(noCostEmi + g))];
const buyerRate = irr(buyerFlows, 0.01) * 12;

export const flatVsReducingRate: Lesson = {
  slug: "flat-vs-reducing-interest-rate",
  title: "Flat vs reducing interest rate: what a loan really costs",
  summary: "Why a flat-rate loan costs nearly twice its headline rate, how to convert any EMI into a reducing-balance rate with Excel's RATE function, and what a no-cost EMI really costs.",
  module: "credit",
  level: "Foundation",
  prerequisites: ["time-value-of-money"],
  outcomes: [
    "Calculate the EMI and total interest on a flat-rate loan and on a reducing-balance loan.",
    "Convert a flat rate, or any EMI, into the equivalent reducing-balance rate using RATE in Excel.",
    "Explain why a flat rate is roughly half the true rate, and when the rule of thumb breaks.",
    "Work out the real cost of a no-cost EMI offer.",
  ],
  hook: [
    `A dealer offers you ${rupees(loan)} for ${years} years at "just ${pct(flat, 0)} flat". A bank offers the same amount at ${pct(f.reducing - 0.02, 0)} on a reducing balance. The dealer's number looks almost half the bank's.`,
    `It isn't. The flat-rate EMI is ${rupees(f.emi)}, and that EMI works out to **${pct(f.reducing, 1)}** a year on a reducing balance. The dealer's loan is the more expensive one. This lesson shows how to see through the quote in one Excel formula. (Loans in this lesson are illustrative, not any lender's offer.)`,
  ],
  sections: [
    {
      id: "two-ways",
      title: "Two ways to quote the same loan",
      blocks: [
        { kind: "p", text: "A **reducing-balance** rate charges interest each month on what you still owe. As the EMIs repay principal, the balance falls and so does the interest. Home loans, and most bank personal loans, are quoted this way." },
        { kind: "p", text: "A **flat** rate charges interest on the original amount for the whole term, as if you never repaid anything. The total interest is simply principal × flat rate × years, added to the principal and divided into equal EMIs. Flat quotes still appear on some vehicle, two-wheeler, consumer-durable and informal loans." },
        { kind: "formula", expr: "Flat EMI = P × (1 + f × y) ÷ (12 × y)", terms: [["P", "Loan amount"], ["f", "Flat rate per year"], ["y", "Term in years"]] },
        { kind: "table", caption: `${rupees(loan)} for ${years} years`, head: ["", `Flat ${pct(flat, 0)}`, `Reducing ${pct(flat, 0)}`], rows: [
          ["EMI", rupees(f.emi), rupees(trueEmi)],
          ["Total interest", rupees(f.interest), rupees(trueInterest)],
          ["Reducing-balance rate", pct(f.reducing, 1), pct(flat, 1)],
        ] },
        { kind: "p", text: `Same principal, same term, same headline number. The flat loan charges ${rupees(extraInterest)} more interest, because it keeps charging interest on principal you have already repaid.` },
      ],
    },
    {
      id: "why-double",
      title: "Why a flat rate is roughly half the true rate",
      blocks: [
        { kind: "p", text: `On a loan repaid in equal EMIs, the balance falls from the full amount towards zero. Over this loan the average balance is ${rupees(avgBalance)}, about ${pct(avgShare, 0)} of the original. A flat rate charges interest on the full amount, so the same rupees of interest on roughly half the money means roughly double the rate.` },
        { kind: "table", caption: "Reducing-balance equivalent of a flat rate", head: ["Flat rate", "Term", "EMI", "Reducing-balance rate", "Multiple"], rows: [
          ...byTerm.map((x) => [pct(flat, 0), `${x.y} yr`, rupees(x.emi), pct(x.reducing, 1), `${num(x.reducing / flat, 2)}×`]),
          ...byRate.filter((x) => x.r !== flat).map((x) => [pct(x.r, 0), `${years} yr`, rupees(x.emi), pct(x.reducing, 1), `${num(x.reducing / x.r, 2)}×`]),
        ] },
        { kind: "callout", tone: "insight", title: "The rule of thumb", text: [
          `Across these loans the reducing-balance rate is ${num(lowMultiple, 2)}× to ${num(highMultiple, 2)}× the flat rate, not 2×. The multiple is a little below 2 because the average balance is a little above half the loan; it falls as the term or the rate rises. Use "about 1.8×" to sanity-check a quote, and RATE to get the exact figure.`,
        ] },
      ],
    },
    {
      id: "in-excel",
      title: "Convert any EMI in Excel",
      blocks: [
        { kind: "p", text: "You don't need to know how a loan was quoted. If you know the amount you receive, the EMI and the number of EMIs, RATE gives the monthly reducing-balance rate. Multiply by 12 for the annual rate lenders quote." },
        { kind: "excel", title: "In Excel or Google Sheets", rows: [
          ["B5", `=B1*(1+B2*B3)/(B3*12)`, rupees(f.emi)],
          ["B6", `=RATE(B3*12, -B5, B1)*12`, pct(f.reducing, 2)],
        ] },
        { kind: "sheet", title: "Convert a flat-rate quote", task: "Change the amount, flat rate and term, then press \"Try it yourself\" and rebuild the EMI, the true rate and the interest comparison.", rows: 10, cols: 2, widths: [300, 140],
          labels: {
            A1: "Loan amount (₹)", A2: "Flat rate per year", A3: "Term (years)",
            A5: "Flat-rate EMI (₹)", A6: "Reducing-balance rate (annual)", A7: "Multiple of the flat rate",
            A8: "Total interest, flat (₹)", A9: "EMI if the same rate were reducing (₹)", A10: "Total interest, reducing (₹)",
          },
          inputs: { B1: String(loan), B2: String(flat), B3: String(years) },
          formulas: {
            B5: "=B1*(1+B2*B3)/(B3*12)", B6: "=RATE(B3*12,-B5,B1)*12", B7: "=B6/B2",
            B8: "=B1*B2*B3", B9: "=PMT(B2/12,B3*12,-B1)", B10: "=B9*B3*12-B1",
          },
          fmt: { B1: "n0", B2: "pct2", B3: "n0", B5: "n0", B6: "pct2", B7: "n2", B8: "n0", B9: "n0", B10: "n0" } },
        { kind: "callout", tone: "warning", title: "Use the amount you actually receive", text: [
          "If the lender deducts a processing fee from the loan, put the net amount in RATE, not the sanctioned amount. The fee raises the true rate further.",
        ] },
      ],
    },
    {
      id: "no-cost-emi",
      title: "What a no-cost EMI really costs",
      blocks: [
        { kind: "p", text: `A ${rupees(price)} phone on a ${months}-month "no-cost EMI" of ${rupees(noCostEmi)}. The interest hasn't disappeared: the bank lends at, say, ${pct(bankRate, 0)}, and the seller gives an upfront discount of ${rupees(discount)}, exactly the interest on ${months} EMIs of ${rupees(noCostEmi)}. The bank finances ${rupees(financed)} and charges interest on it.` },
        { kind: "table", caption: "What you pay beyond the cash price", head: ["Item", "Amount"], rows: [
          [`GST at ${pct(gstRate, 0)} on the interest`, rupees(gstTotal)],
          [`Processing fee ${rupees(fee)} plus GST`, rupees(feeWithGst)],
          ["Total extra", rupees(extraCost)],
          ["As a share of the price", pct(extraCost / price, 2)],
          ["As an annual rate versus paying cash", pct(buyerRate, 1)],
        ] },
        { kind: "p", text: `${rupees(extraCost)} sounds small, but you pay it to spread ${rupees(price)} over only ${months} months, so as an annual rate it is ${pct(buyerRate, 1)}. If the seller offers a cash discount that you lose by choosing the EMI, add it to the cost.` },
      ],
    },
  ],
  gap: [
    { theory: `A ${pct(flat, 0)} flat loan costs ${pct(flat, 0)} a year.`, practice: `It costs about ${pct(f.reducing, 1)} a year on a reducing balance. The flat rate charges interest on money already repaid.` },
    { theory: "A flat rate is exactly half the true rate.", practice: `Close, but the multiple is ${num(lowMultiple, 2)}× to ${num(highMultiple, 2)}× on these loans, not 2×. Use RATE for the exact figure.` },
    { theory: "No-cost EMI means no cost.", practice: `On a ${rupees(price)} purchase over ${months} months, GST on interest and the fee add ${rupees(extraCost)}, which is ${pct(buyerRate, 1)} a year versus paying cash.` },
  ],
  mistakes: [
    "Comparing a flat-rate quote with a reducing-balance quote as if they were the same kind of number.",
    "Using the sanctioned loan amount in RATE when a processing fee is deducted upfront.",
    "Forgetting to multiply RATE's monthly answer by 12.",
    "Giving PMT or RATE the loan and the EMI with the same sign: one must be negative.",
    "Ignoring GST and fees on no-cost EMI offers, or a cash discount you give up by choosing the EMI.",
  ],
  interview: [
    { q: "A lender quotes 10% flat for three years. What's the effective cost?", a: `Interest is 10% × 3 = 30% of the principal, spread over 36 equal EMIs. Solving for the reducing-balance rate that gives the same EMI, with RATE in Excel, gives about ${pct(f.reducing, 1)} a year, because the flat rate charges interest on the full principal even as it is repaid.` },
    { q: "Why is the true rate on a flat loan close to double the flat rate?", a: "With equal EMIs the balance falls from the full amount towards zero, so the average balance is about half the loan. Charging the same interest on half the money is about twice the rate. The multiple is a little under 2 because the average balance is a little over half." },
    { q: "How would you compare two loan offers with different fees and quoting conventions?", a: "Convert each to the cash flows you actually get and pay: the net amount received after fees, then each EMI. Solve for the rate that sets their present value to zero (RATE or IRR) and compare those annualised rates." },
  ],
  quiz: [
    { q: `${rupees(loan)} at ${pct(flat, 0)} flat for ${years} years. What is the EMI?`, options: [rupees(trueEmi), rupees(f.emi), rupees(loan / f.n), rupees(f.interest / f.n)], answer: 1, why: `(${rupees(loan)} + ${rupees(f.interest)} of flat interest) ÷ ${f.n} = ${rupees(f.emi)}. ${rupees(trueEmi)} is the EMI at ${pct(flat, 0)} on a reducing balance.` },
    { q: "Roughly what reducing-balance rate is a 10% flat rate equal to?", options: ["5%", "10%", "About 18%", "30%"], answer: 2, why: `About ${pct(f.reducing, 1)} over three years. The multiple of the flat rate is a little under 2.` },
    { q: "Which Excel function converts an EMI into an interest rate?", options: ["PMT", "NPER", "RATE", "FV"], answer: 2, why: "RATE(number of payments, −payment, amount received) returns the rate per period. Multiply a monthly rate by 12 for the annual rate." },
  ],
  apply: {
    problems: [],
    models: [],
    cases: [],
    tools: ["tvm"],
  },
  glossary: [
    { term: "Flat interest rate", definition: "A rate charged on the original loan amount for the whole term, even as the loan is repaid. Total interest = principal × flat rate × years." },
    { term: "Reducing-balance rate", definition: "A rate charged each period on the principal still owed. The standard way to compare loans." },
    { term: "No-cost EMI", definition: "An instalment plan where the seller discounts the price by the bank's interest, so the EMIs add up to the list price. GST on the interest and fees still apply." },
    { term: "Processing fee", definition: "A one-off charge for arranging a loan, often deducted from the amount disbursed. It raises the loan's true cost." },
  ],
};
