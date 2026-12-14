import { amortizationSchedule, pmt } from "@/lib/finance/tvm";
import { num, pct } from "@/lib/problems/format";
import type { Lesson } from "../types";

// ---------- Rent or buy a home: the maths ----------

const lakh = (x: number) => `₹${num(x / 1e5, 2)} lakh`;
const rupees = (x: number) => `₹${num(x)}`;
const crore = (x: number) => `₹${num(x / 1e7, 2)} crore`;

// An illustrative flat and loan, not a market quote.
const price = 10_000_000;
const downShare = 0.2;
const down = price * downShare;
const loan = price - down;
const rate = 0.085;
const years = 20;
const monthlyRent = 25_000;
const rentGrowth = 0.05;
const investReturn = 0.07;
const maintShare = 0.005;
const horizon = 10;

const emi = pmt(rate / 12, years * 12, loan);
const schedule = amortizationSchedule(loan, rate, years);
const year1Interest = schedule.slice(0, 12).reduce((s, r) => s + r.interest, 0);
const year1Principal = schedule.slice(0, 12).reduce((s, r) => s + r.principal, 0);
const opportunity = down * investReturn;
const maintenance = price * maintShare;
const ownCost = year1Interest + opportunity + maintenance;
const rentYear = monthlyRent * 12;
const rentalYield = rentYear / price;
const breakEven1 = (ownCost - rentYear) / price;

// Ten years: the renter invests the down payment, then each month the gap between owning costs (EMI + maintenance) and rent.
let renterWealth = down;
{
  const m = investReturn / 12;
  for (let t = 0; t < horizon * 12; t++) {
    const rent = monthlyRent * Math.pow(1 + rentGrowth, Math.floor(t / 12));
    renterWealth = renterWealth * (1 + m) + (emi + maintenance / 12 - rent);
  }
}
const balanceAtHorizon = schedule[horizon * 12 - 1].balance;
const ownerWealth = (g: number) => price * Math.pow(1 + g, horizon) - balanceAtHorizon;
let breakEven10 = 0;
{
  let lo = 0;
  let hi = 0.3;
  for (let i = 0; i < 200; i++) {
    const g = (lo + hi) / 2;
    if (ownerWealth(g) < renterWealth) lo = g;
    else hi = g;
  }
  breakEven10 = (lo + hi) / 2;
}
const growthCases = [0.03, 0.05, 0.07];

export const rentVsBuy: Lesson = {
  slug: "rent-vs-buy-home-calculation",
  title: "Rent or buy a home: the maths",
  summary: "How to compare renting and buying a home with numbers instead of slogans: the true yearly cost of owning, the price growth buying needs to break even, a ten-year wealth comparison, and a live Excel sheet for your own city.",
  module: "credit",
  level: "Foundation",
  prerequisites: ["time-value-of-money"],
  outcomes: [
    "Separate the cost of owning (interest, lost return on the down payment, maintenance) from the saving inside an EMI (principal).",
    "Calculate the yearly price growth a home needs for buying to beat renting.",
    "Compare a buyer's and a renter's wealth after ten years, with the renter investing the difference.",
    "List what the simple comparison leaves out and which way each item tips the answer.",
  ],
  hook: [
    `A ${crore(price)} flat rents for ${rupees(monthlyRent)} a month. Buying it with ${lakh(down)} down and a ${lakh(loan)} loan at ${pct(rate, 1)} means an EMI of ${rupees(emi)}, almost three times the rent. "Rent is dead money," people say. So is interest: in year one the loan charges ${lakh(year1Interest)} of it.`,
    `Neither slogan settles it. With the numbers in this lesson, buying beats renting over ten years only if the flat's price grows faster than about **${pct(breakEven10, 1)} a year**. Whether that's likely where you live is the real question. (The flat, loan and returns here are illustrative, not a market quote.)`,
  ],
  sections: [
    {
      id: "cost-of-owning",
      title: "What owning really costs each year",
      blocks: [
        { kind: "p", text: "An EMI mixes two things. The **interest** part is a cost, like rent. The **principal** part isn't a cost at all: it's savings that become your equity in the flat. So comparing the EMI with the rent overstates what owning costs." },
        { kind: "p", text: "Two costs of owning don't show up in the EMI. The down payment could have been invested, so its lost return is an **opportunity cost**. And an owner pays for maintenance and repairs that a tenant doesn't." },
        { kind: "table", caption: `Year 1, ${crore(price)} flat, ${pct(downShare, 0)} down, ${pct(rate, 1)} for ${years} years`, head: ["", "Amount"], rows: [
          ["Interest paid in year 1", lakh(year1Interest)],
          [`Return given up on ${lakh(down)} down at ${pct(investReturn, 0)}`, lakh(opportunity)],
          [`Maintenance at ${pct(maintShare, 1)} of the price`, lakh(maintenance)],
          ["Cost of owning in year 1", lakh(ownCost)],
          [`Rent at ${rupees(monthlyRent)} a month`, lakh(rentYear)],
        ] },
        { kind: "p", text: `The ${lakh(year1Principal)} of principal repaid in year one is left out on purpose: you still have it, as equity. Owning costs ${lakh(ownCost - rentYear)} more than renting in year one, so buying only wins that year if the flat gains at least that much in value, about **${pct(breakEven1, 1)}** of the price.` },
        { kind: "callout", tone: "insight", title: "Rental yield is the quick test", text: [
          `Rent ÷ price is the rental yield: here ${pct(rentalYield, 1)}. When the yield is far below the loan rate, renting is cheap relative to buying, and buying has to be justified by price growth. When the yield is close to the loan rate, buying needs much less growth to win.`,
        ] },
      ],
    },
    {
      id: "ten-years",
      title: "Ten years: buyer vs renter",
      blocks: [
        { kind: "p", text: `A fair comparison gives both people the same money. The buyer pays the down payment, the EMI and maintenance. The renter invests the down payment instead, pays rent (rising ${pct(rentGrowth, 0)} a year), and invests the gap between what the buyer pays each month and the rent, all at ${pct(investReturn, 0)} a year.` },
        { kind: "table", caption: `Wealth after ${horizon} years`, head: ["Flat's price growth a year", "Buyer: flat value − loan balance", "Renter: investments", "Better off"], rows: growthCases.map((g) => {
          const o = ownerWealth(g);
          return [pct(g, 0), crore(o), crore(renterWealth), o > renterWealth ? "Buyer" : "Renter"];
        }) },
        { kind: "p", text: `After ${horizon} years the loan balance is still ${lakh(balanceAtHorizon)}. The renter's portfolio is ${crore(renterWealth)} whatever happens to house prices. The buyer comes out ahead only if the flat grows faster than about **${pct(breakEven10, 1)} a year**.` },
        { kind: "callout", tone: "warning", title: "The renter has to actually invest the difference", text: [
          "The comparison only holds if the renter invests the down payment and the monthly gap, every month, for ten years. A renter who spends it is worse off than either line in the table. A home loan forces saving; renting relies on discipline.",
        ] },
      ],
    },
    {
      id: "in-excel",
      title: "Run it for your own city",
      blocks: [
        { kind: "p", text: "CUMIPMT adds up the interest over a range of months, so year-one interest is one formula. The break-even growth is the gap between owning and renting costs, divided by the price." },
        { kind: "excel", title: "In Excel or Google Sheets", rows: [
          ["B10", "=PMT(B3/12,B4*12,-B9)", rupees(emi)],
          ["B11", "=-CUMIPMT(B3/12,B4*12,B9,1,12,0)", rupees(year1Interest)],
          ["B16", "=(B14-B15)/B1", pct(breakEven1, 2)],
        ] },
        { kind: "sheet", title: "Rent or buy: year one", task: "Put in a flat and rent from your city. Then press \"Try it yourself\" and rebuild the EMI, the cost of owning and the break-even price growth.", rows: 16, cols: 2, widths: [320, 140],
          labels: {
            A1: "Flat price (₹)", A2: "Down payment share", A3: "Loan rate", A4: "Loan term (years)", A5: "Monthly rent (₹)", A6: "Return on the down payment elsewhere", A7: "Maintenance (share of price, a year)",
            A9: "Loan amount (₹)", A10: "EMI (₹)", A11: "Interest in year 1 (₹)", A12: "Return given up on the down payment (₹)", A13: "Maintenance (₹)", A14: "Cost of owning in year 1 (₹)", A15: "Rent for the year (₹)", A16: "Price growth needed to break even",
          },
          inputs: { B1: String(price), B2: String(downShare), B3: String(rate), B4: String(years), B5: String(monthlyRent), B6: String(investReturn), B7: String(maintShare) },
          formulas: {
            B9: "=B1*(1-B2)", B10: "=PMT(B3/12,B4*12,-B9)", B11: "=-CUMIPMT(B3/12,B4*12,B9,1,12,0)", B12: "=B1*B2*B6", B13: "=B1*B7",
            B14: "=B11+B12+B13", B15: "=B5*12", B16: "=(B14-B15)/B1",
          },
          fmt: { B1: "n0", B2: "pct1", B3: "pct2", B4: "n0", B5: "n0", B6: "pct1", B7: "pct1", B9: "n0", B10: "n0", B11: "n0", B12: "n0", B13: "n0", B14: "n0", B15: "n0", B16: "pct2" } },
      ],
    },
    {
      id: "left-out",
      title: "What the simple maths leaves out",
      blocks: [
        { kind: "list", items: [
          "**Purchase costs.** Stamp duty, registration and brokerage are paid upfront and never come back. They raise the growth buying needs.",
          "**Tax.** Interest and principal on a home loan may qualify for deductions, depending on the tax regime you use. If you use them, they lower the effective cost of owning.",
          "**Rent increases.** Rent rises over time while an EMI doesn't; the ten-year table assumes 5% a year.",
          "**Flexibility.** Renting makes it cheap to move for a job. Selling a flat takes time and costs money.",
          "**Risk and leverage.** A loan magnifies price moves both ways. A 10% fall in the flat's price is a 50% fall in a 20% down payment.",
        ] },
        { kind: "callout", tone: "desk", title: "How advisers frame it", text: [
          "Many planners treat a home you live in as consumption first and an investment second. They check that the EMI is affordable and that an emergency fund survives the down payment, then compare against renting with numbers like the ones above.",
        ] },
      ],
    },
  ],
  gap: [
    { theory: "Rent is dead money; an EMI builds wealth.", practice: `Only the principal builds wealth. In year one, ${lakh(year1Interest)} of interest is as much a cost as ${lakh(rentYear)} of rent.` },
    { theory: "Compare the EMI with the rent.", practice: `Compare the cost of owning (interest, lost return, maintenance: ${lakh(ownCost)}) with the rent (${lakh(rentYear)}).` },
    { theory: "Property always goes up, so buying wins.", practice: `Over ten years here, buying wins only above about ${pct(breakEven10, 1)} a year of price growth, and only if the renter would otherwise invest the difference.` },
  ],
  mistakes: [
    "Counting the whole EMI as the cost of owning, including the principal you keep as equity.",
    "Forgetting the return the down payment could have earned.",
    "Ignoring maintenance, purchase costs and tax effects.",
    "Assuming the renter invests the difference when in practice they would spend it.",
    "Treating a home's price growth as certain.",
  ],
  interview: [
    { q: "How would you decide whether to rent or buy?", a: "Compare the yearly cost of owning (interest, the opportunity cost of the down payment, maintenance) with the rent, then ask what price growth makes up the gap. Over a longer horizon, compare the buyer's equity with what the renter would have by investing the same cash. Add purchase costs, tax and flexibility." },
    { q: "Why isn't the whole EMI a cost?", a: "The EMI is interest plus principal. The principal reduces the loan, so it becomes the owner's equity in the home. Only the interest, like rent, is spent." },
    { q: "What does a low rental yield tell you?", a: "Rent is cheap relative to the price. Buying then depends on price growth to beat renting, because the rent saved covers only a small part of the interest and opportunity cost." },
  ],
  quiz: [
    { q: `In year one on this loan, which part of the EMI is a cost comparable to rent?`, options: ["The whole EMI", "Only the principal", "Only the interest", "Neither"], answer: 2, why: `Interest of ${lakh(year1Interest)} is spent; the ${lakh(year1Principal)} of principal becomes equity.` },
    { q: "What is the rental yield on this flat?", options: [pct(rentalYield / 2, 1), pct(rentalYield, 1), pct(rate, 1), pct(investReturn, 1)], answer: 1, why: `${lakh(rentYear)} of rent ÷ ${crore(price)} = ${pct(rentalYield, 1)}.` },
    { q: "Which Excel function adds up the interest paid between two months of a loan?", options: ["PMT", "CUMIPMT", "NPER", "FV"], answer: 1, why: "CUMIPMT(rate, periods, loan, start, end, type) returns the total interest from the start period to the end period, as a negative number." },
  ],
  apply: {
    problems: [],
    models: [],
    cases: [],
    tools: ["tvm"],
  },
  glossary: [
    { term: "Rental yield", definition: "A year's rent as a share of the property's price. A quick measure of how cheap renting is compared with buying." },
    { term: "Opportunity cost", definition: "The return you give up by using money one way instead of the next-best way, such as the return a down payment could have earned if invested." },
    { term: "Break-even price growth", definition: "The yearly rise in a home's price at which buying and renting leave you equally well off." },
    { term: "Home equity", definition: "A home's value minus the loan still owed on it: the part of the home that is really yours." },
  ],
};
