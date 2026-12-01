import assert from "node:assert/strict";
import test from "node:test";
import { classifyFiling, sponsorShouldQueue, withRole } from "./classify.ts";

test("classifies prospectus supplements and free writing prospectuses as new issues", () => {
  assert.equal(classifyFiling("424B2", []).hint, "new issue");
  assert.equal(classifyFiling("424B5", []).hint, "new issue");
  assert.equal(classifyFiling("FWP", []).hint, "new issue");
  assert.match(classifyFiling("424B4", []).detail, /equity IPO/);
});

test("classifies 8-K items and amendments", () => {
  assert.equal(classifyFiling("8-K", ["8.01", "2.04"]).hint, "repayment");
  assert.equal(classifyFiling("8-K", ["2.03"]).hint, "new issue");
  assert.equal(classifyFiling("8-K", ["1.02"]).hint, "termination");
  assert.equal(classifyFiling("8-K", ["1.01", "9.01"]).hint, "material agreement");
  assert.equal(classifyFiling("8-K", ["7.01"]).hint, "current report");
  assert.equal(classifyFiling("8-K/A", ["2.03"]).hint, "amendment");
  assert.equal(classifyFiling("10-Q", []).hint, "quarterly update");
  assert.equal(classifyFiling("10-K", []).hint, "annual update");
  assert.equal(classifyFiling("6-K", []).hint, "quarterly update");
});

test("sponsor filings keep debt items and drop ordinary 8-Ks", () => {
  assert.equal(sponsorShouldQueue("8-K", ["7.01"]), false);
  assert.equal(sponsorShouldQueue("8-K", ["2.03", "9.01"]), true);
  assert.equal(sponsorShouldQueue("424B5", []), true);
  const sponsor = withRole(classifyFiling("8-K", ["1.01"]), "sponsor");
  assert.match(sponsor.detail, /not the project SPV/);
});
