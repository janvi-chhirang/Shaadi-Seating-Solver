
from pydantic import ValidationError

from app.models import OptimizationRequest
from app.optimizer import SeatingOptimizer


optimizer = SeatingOptimizer()


def make_guest(guest_id, accessible=False):
    return {
        "guestId": guest_id,
        "name": f"Guest {guest_id}",
        "familyId": "FAMILY_001",
        "requiresAccessibleSeating": accessible,
    }


def make_table(table_id, number, capacity=10, accessible=False):
    return {
        "tableId": table_id,
        "tableNumber": number,
        "capacity": capacity,
        "zone": "FAMILY",
        "accessible": accessible,
    }


def check_solution(request, result):
    assert result["status"] in ("OPTIMAL", "FEASIBLE"), (
        f"Expected feasible result, got {result['status']}"
    )

    assignments = result["assignments"]

    guest_ids = [a["guestId"] for a in assignments]

    # Every guest must be assigned exactly once.
    assert len(guest_ids) == len(set(guest_ids))
    assert set(guest_ids) == {g.guestId for g in request.guests}

    guests = {g.guestId: g for g in request.guests}
    tables = {t.tableId: t for t in request.tables}

    occupancy = {}

    for assignment in assignments:
        guest_id = assignment["guestId"]
        table_id = assignment["tableId"]

        assert table_id in tables

        occupancy[table_id] = occupancy.get(table_id, 0) + 1

        assert occupancy[table_id] <= tables[table_id].capacity

        if guests[guest_id].requiresAccessibleSeating:
            assert tables[table_id].accessible

    # Validate hard together/apart constraints.
    guest_to_table = {
        a["guestId"]: a["tableId"]
        for a in assignments
    }

    for constraint in request.constraints:
        if constraint.priority != "HARD":
            continue

        assigned_tables = [
            guest_to_table[g] for g in constraint.guestIds
        ]

        if constraint.constraintType == "MUST_SIT_TOGETHER":
            assert len(set(assigned_tables)) == 1

        elif constraint.constraintType == "CANNOT_SIT_TOGETHER":
            assert len(set(assigned_tables)) == len(assigned_tables)


def test_normal_seating():
    print("\n[TEST 1] Normal feasible seating")

    request = OptimizationRequest(
        guests=[
            make_guest("G1", True),
            make_guest("G2"),
            make_guest("G3"),
            make_guest("G4"),
            make_guest("G5"),
            make_guest("G6"),
        ],
        tables=[
            make_table("T1", 1, 4, True),
            make_table("T2", 2, 4, False),
        ],
        constraints=[
            {
                "constraintType": "MUST_SIT_TOGETHER",
                "guestIds": ["G1", "G2"],
                "priority": "HARD",
            },
            {
                "constraintType": "CANNOT_SIT_TOGETHER",
                "guestIds": ["G3", "G4"],
                "priority": "HARD",
            },
        ],
    )

    result = optimizer.optimize(request)
    check_solution(request, result)

    print("PASSED:", result["status"])


def test_large_family_impossible():
    print("\n[TEST 2] Family larger than every table")

    # 12 family members must sit together.
    # Each table has capacity 10.
    guests = [
        make_guest(f"G{i}") for i in range(1, 13)
    ]

    request = OptimizationRequest(
        guests=guests,
        tables=[
            make_table("T1", 1, 10),
            make_table("T2", 2, 10),
        ],
        constraints=[
            {
                "constraintType": "MUST_SIT_TOGETHER",
                "guestIds": [g["guestId"] for g in guests],
                "priority": "HARD",
            }
        ],
    )

    result = optimizer.optimize(request)

    assert result["status"] not in ("OPTIMAL", "FEASIBLE"), (
        "Solver incorrectly accepted an impossible family arrangement"
    )

    print("PASSED: Impossible family arrangement rejected")
    print("Solver status:", result["status"])


def test_insufficient_total_capacity():
    print("\n[TEST 3] Insufficient total table capacity")

    try:
        OptimizationRequest(
            guests=[
                make_guest("G1"),
                make_guest("G2"),
                make_guest("G3"),
                make_guest("G4"),
                make_guest("G5"),
            ],
            tables=[
                make_table("T1", 1, 2),
                make_table("T2", 2, 2),
            ],
        )

    except ValidationError as error:
        assert "Total table capacity is insufficient" in str(error)
        print("PASSED: Insufficient capacity rejected")
        return

    raise AssertionError("Insufficient capacity was not rejected")


def test_insufficient_accessible_capacity():
    print("\n[TEST 4] Insufficient accessible seating")

    try:
        OptimizationRequest(
            guests=[
                make_guest("G1", True),
                make_guest("G2", True),
                make_guest("G3", True),
            ],
            tables=[
                make_table("T1", 1, 2, True),
                make_table("T2", 2, 5, False),
            ],
        )

    except ValidationError as error:
        assert (
            "Not enough accessible seating capacity" in str(error)
        )
        print("PASSED: Insufficient accessible capacity rejected")
        return

    raise AssertionError("Insufficient accessible capacity was not rejected")


def test_conflicting_constraints():
    print("\n[TEST 5] Conflicting together/apart constraints")

    request = OptimizationRequest(
        guests=[
            make_guest("G1"),
            make_guest("G2"),
            make_guest("G3"),
            make_guest("G4"),
        ],
        tables=[
            make_table("T1", 1, 2),
            make_table("T2", 2, 2),
        ],
        constraints=[
            {
                "constraintType": "MUST_SIT_TOGETHER",
                "guestIds": ["G1", "G2"],
                "priority": "HARD",
            },
            {
                "constraintType": "CANNOT_SIT_TOGETHER",
                "guestIds": ["G1", "G2"],
                "priority": "HARD",
            },
        ],
    )

    result = optimizer.optimize(request)

    assert result["status"] not in ("OPTIMAL", "FEASIBLE"), (
        "Solver accepted contradictory hard constraints"
    )

    print("PASSED: Contradictory constraints rejected")
    print("Solver status:", result["status"])


def main():
    tests = [
        test_normal_seating,
        test_large_family_impossible,
        test_insufficient_total_capacity,
        test_insufficient_accessible_capacity,
        test_conflicting_constraints,
    ]

    passed = 0
    failed = 0

    print("\n" + "=" * 55)
    print("SHAADI SOLVER - EDGE CASE TESTS")
    print("=" * 55)

    for test in tests:
        try:
            test()
            passed += 1

        except Exception as error:
            failed += 1
            print("FAILED:", test.__name__)
            print("Reason:", error)

    print("\n" + "=" * 55)
    print("EDGE CASE TEST REPORT")
    print("=" * 55)
    print("Passed:", passed)
    print("Failed:", failed)
    print("Total:", len(tests))

    print(
        "\nOverall:",
        "PASSED" if failed == 0 else "NEEDS FIXING"
    )


if __name__ == "__main__":
    main()
