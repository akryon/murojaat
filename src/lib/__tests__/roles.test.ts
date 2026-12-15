import { describe, expect, it } from "vitest";
import { allowedNext, canSee } from "@/lib/roles";

const gasIssue = (status: string) => ({ status, category: "gas" });
const dispatcher = { role: "dispatcher" as const };
const gas = { role: "agency" as const, agency: "gas" as const };
const water = { role: "agency" as const, agency: "water" as const };

describe("roles: hokimiyat hands over, the agency does the work", () => {
  it("dispatcher can only hand over, reject or send back", () => {
    expect(allowedNext(dispatcher, gasIssue("new"))).toEqual(["assigned", "rejected"]);
    expect(allowedNext(dispatcher, gasIssue("assigned"))).toEqual([]);
    expect(allowedNext(dispatcher, gasIssue("in_progress"))).toEqual([]);
    expect(allowedNext(dispatcher, gasIssue("resolved"))).toEqual(["assigned"]);
  });

  it("only the assigned agency starts and finishes the work", () => {
    expect(allowedNext(gas, gasIssue("assigned"))).toEqual(["in_progress", "new"]);
    expect(allowedNext(gas, gasIssue("in_progress"))).toEqual(["resolved", "new"]);
    expect(allowedNext(water, gasIssue("assigned"))).toEqual([]);
  });

  it("an agency sees only problems handed over to it", () => {
    expect(canSee(gas, gasIssue("new"))).toBe(false);
    expect(canSee(gas, gasIssue("assigned"))).toBe(true);
    expect(canSee(gas, gasIssue("rejected"))).toBe(false);
    expect(canSee(water, gasIssue("assigned"))).toBe(false);
    expect(canSee(dispatcher, gasIssue("new"))).toBe(true);
  });
});
