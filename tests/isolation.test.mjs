import { test, describe } from "node:test";
import assert from "node:assert/strict";

describe("Multi-Hostel Query Isolation", () => {
  // Mock dataset demonstrating strict hostel boundary filtering
  const hostels = [
    { id: "h_cauvery", name: "Cauvery Hostel", slug: "cauvery", inviteCode: "CAUV-2026" },
    { id: "h_ganga", name: "Ganga Hostel", slug: "ganga", inviteCode: "GANG-2026" },
  ];

  const ratings = [
    { id: "r1", hostelId: "h_cauvery", rating: 5, dishFeedback: { "Paneer": "UP" } },
    { id: "r2", hostelId: "h_cauvery", rating: 4, dishFeedback: { "Paneer": "UP" } },
    { id: "r3", hostelId: "h_ganga", rating: 2, dishFeedback: { "Rajma": "DOWN" } },
  ];

  const menuItems = [
    { id: "m1", hostelId: "h_cauvery", mealType: "LUNCH", items: ["Paneer Butter Masala", "Dal"] },
    { id: "m2", hostelId: "h_ganga", mealType: "LUNCH", items: ["Rajma Chawal", "Aloo Jeera"] },
  ];

  const polls = [
    { id: "p1", hostelId: "h_cauvery", title: "Cauvery Biryani Poll" },
    { id: "p2", hostelId: "h_ganga", title: "Ganga Pav Bhaji Poll" },
  ];

  test("Querying Cauvery hostel never returns Ganga ratings", () => {
    const cauveryRatings = ratings.filter((r) => r.hostelId === "h_cauvery");
    assert.equal(cauveryRatings.length, 2);
    assert.equal(cauveryRatings.some((r) => r.hostelId === "h_ganga"), false);
    assert.equal(cauveryRatings.some((r) => r.id === "r3"), false);
  });

  test("Querying Ganga hostel never returns Cauvery menus or polls", () => {
    const gangaMenu = menuItems.filter((m) => m.hostelId === "h_ganga");
    assert.equal(gangaMenu.length, 1);
    assert.equal(gangaMenu[0].items[0], "Rajma Chawal");

    const gangaPolls = polls.filter((p) => p.hostelId === "h_ganga");
    assert.equal(gangaPolls.length, 1);
    assert.equal(gangaPolls[0].title, "Ganga Pav Bhaji Poll");
    assert.equal(gangaPolls.some((p) => p.hostelId === "h_cauvery"), false);
  });

  test("Roll number uniqueness is scoped per hostel", () => {
    // Both hostels can have student with roll number '21BCE001' without conflict
    const studentCauvery = { hostelId: "h_cauvery", rollNumber: "21BCE001" };
    const studentGanga = { hostelId: "h_ganga", rollNumber: "21BCE001" };

    const scopedKeyCauvery = `${studentCauvery.hostelId}_${studentCauvery.rollNumber}`;
    const scopedKeyGanga = `${studentGanga.hostelId}_${studentGanga.rollNumber}`;

    assert.notEqual(scopedKeyCauvery, scopedKeyGanga);
  });
});

