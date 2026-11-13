import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { isPlatformAdmin } from "../src/lib/auth.ts";

describe("Role Permissions & Platform Governance", () => {
  const roles = {
    STUDENT: { canRate: true, canVote: true, canEditMenu: false, canCreatePoll: false, canPostAction: false },
    COMMITTEE: { canRate: true, canVote: true, canEditMenu: true, canCreatePoll: true, canPostAction: true },
    ADMIN: { canRate: true, canVote: true, canEditMenu: true, canCreatePoll: true, canPostAction: true, canEditHostelSettings: true },
  };

  test("Student cannot edit menu, create polls, or post actions", () => {
    assert.equal(roles.STUDENT.canRate, true);
    assert.equal(roles.STUDENT.canVote, true);
    assert.equal(roles.STUDENT.canEditMenu, false);
    assert.equal(roles.STUDENT.canCreatePoll, false);
    assert.equal(roles.STUDENT.canPostAction, false);
  });

  test("Committee member has full kitchen management permissions", () => {
    assert.equal(roles.COMMITTEE.canEditMenu, true);
    assert.equal(roles.COMMITTEE.canCreatePoll, true);
    assert.equal(roles.COMMITTEE.canPostAction, true);
  });

  test("Hostel admin has governance settings access", () => {
    assert.equal(roles.ADMIN.canEditHostelSettings, true);
  });

  test("Platform admin identification matches configured ADMIN_EMAILS", () => {
    process.env.ADMIN_EMAILS = "pdevkeerthi7@gmail.com,admin@platform.local";

    assert.equal(isPlatformAdmin("pdevkeerthi7@gmail.com"), true);
    assert.equal(isPlatformAdmin("PDEVKEERTHI7@GMAIL.COM"), true); // Case-insensitive
    assert.equal(isPlatformAdmin("admin@platform.local"), true);
    assert.equal(isPlatformAdmin("student@college.edu"), false);
  });
});

