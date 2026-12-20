
import random
import time
from collections import Counter

from app.models import OptimizationRequest
from app.optimizer import SeatingOptimizer


# =====================================================
# BENCHMARK CONFIGURATION
# =====================================================

RANDOM_SEED = 42
BENCHMARKS = [
    (100, 10),
    (250, 25),
    (500, 50),
    (1000, 100),
]

SOLVER_TIMEOUT_SECONDS = 30

optimizer = SeatingOptimizer()


# =====================================================
# GENERATE TEST INPUT
# =====================================================

def generate_request(guest_count, table_count):
    random.seed(RANDOM_SEED + guest_count)

    guests = []

    for i in range(1, guest_count + 1):
        guests.append({
            "guestId": f"G{i:05}",
            "name": f"Guest {i}",
            "familyId": f"FAMILY_{(i - 1) // 10:04}",
            "requiresAccessibleSeating": i <= guest_count // 10,
        })

    tables = []

    accessible_tables = max(1, table_count // 5)

    for i in range(1, table_count + 1):
        capacity = random.choice([12, 14, 16])

        tables.append({
            "tableId": f"T{i:04}",
            "tableNumber": i,
            "capacity": capacity,
            "zone": (
                "FAMILY" if i <= table_count // 4 else
                "FRIENDS" if i <= table_count // 2 else
                "VIP" if i <= 3 * table_count // 4 else
                "GENERAL"
            ),
            "accessible": i <= accessible_tables,
        })

    constraints = []

    # Hard together constraints.
    pair_count = min(guest_count // 20, 50)

    for i in range(pair_count):
        first = guest_count // 10 + 1 + i * 2

        if first + 1 > guest_count:
            break

        constraints.append({
            "constraintType": "MUST_SIT_TOGETHER",
            "guestIds": [
                f"G{first:05}",
                f"G{first + 1:05}",
            ],
            "priority": "HARD",
        })

    # Hard apart constraints.
    apart_count = min(guest_count // 10, 100)

    for i in range(apart_count):
        first = guest_count // 3 + 1 + i * 2

        if first + 1 > guest_count:
            break

        constraints.append({
            "constraintType": "CANNOT_SIT_TOGETHER",
            "guestIds": [
                f"G{first:05}",
                f"G{first + 1:05}",
            ],
            "priority": "HARD",
        })

    # Soft preferred-zone constraints.
    zones = ["FAMILY", "FRIENDS", "VIP", "GENERAL"]
    priorities = ["HIGH", "MEDIUM", "LOW"]

    preference_count = min(guest_count // 5, 100)

    for i in range(preference_count):
        guest_id = f"G{i + 1:05}"

        constraints.append({
            "constraintType": "PREFERRED_ZONE",
            "guestIds": [guest_id],
            "priority": "SOFT",
            "preferencePriority": random.choice(priorities),
            "zone": random.choice(zones),
        })

    # Soft preferred-table constraints.
    for i in range(preference_count):
        guest_id = f"G{preference_count + i + 1:05}"

        if preference_count + i + 1 > guest_count:
            break

        constraints.append({
            "constraintType": "PREFERRED_TABLE",
            "guestIds": [guest_id],
            "priority": "SOFT",
            "preferencePriority": random.choice(priorities),
            "tableId": f"T{random.randint(1, table_count):04}",
        })

    return OptimizationRequest(
        guests=guests,
        tables=tables,
        constraints=constraints,
    )


# =====================================================
# INDEPENDENT RESULT VALIDATION
# =====================================================

def validate_solution(request, assignments):
    errors = []

    guests = {g.guestId: g for g in request.guests}
    tables = {t.tableId: t for t in request.tables}

    guest_ids = [a.get("guestId") for a in assignments]

    # Guest uniqueness.
    if len(guest_ids) != len(set(guest_ids)):
        errors.append("Duplicate guest assignments.")

    assigned = set(guest_ids)
    expected = set(guests)

    if assigned != expected:
        errors.append(
            f"Guest coverage mismatch: missing={len(expected - assigned)}, "
            f"unknown={len(assigned - expected)}"
        )

    guest_to_table = {}

    for assignment in assignments:
        guest_id = assignment.get("guestId")
        table_id = assignment.get("tableId")

        if guest_id not in guests:
            errors.append(f"Unknown guest: {guest_id}")
            continue

        if table_id not in tables:
            errors.append(f"Unknown table: {table_id}")
            continue

        guest_to_table[guest_id] = table_id

    # Capacity.
    occupancy = Counter(guest_to_table.values())

    for table_id, count in occupancy.items():
        if count > tables[table_id].capacity:
            errors.append(
                f"Capacity exceeded at {table_id}: {count}/"
                f"{tables[table_id].capacity}"
            )

    # Accessibility.
    for guest_id, table_id in guest_to_table.items():
        guest = guests[guest_id]
        table = tables[table_id]

        if guest.requiresAccessibleSeating and not table.accessible:
            errors.append(
                f"Accessibility violation for guest {guest_id}"
            )

    # Hard constraints.
    for constraint in request.constraints:
        if constraint.priority != "HARD":
            continue

        ids = constraint.guestIds

        # Missing assignment already reported above.
        if not all(guest_id in guest_to_table for guest_id in ids):
            continue

        assigned_tables = [
            guest_to_table[guest_id] for guest_id in ids
        ]

        if constraint.constraintType == "MUST_SIT_TOGETHER":
            if len(set(assigned_tables)) != 1:
                errors.append(
                    f"MUST_SIT_TOGETHER violated: {ids}"
                )

        elif constraint.constraintType == "CANNOT_SIT_TOGETHER":
            if len(set(assigned_tables)) != len(assigned_tables):
                errors.append(
                    f"CANNOT_SIT_TOGETHER violated: {ids}"
                )

    return errors, occupancy


# =====================================================
# RUN ONE BENCHMARK
# =====================================================

def run_benchmark(guest_count, table_count):
    print("\n" + "=" * 65)
    print(f"BENCHMARK: {guest_count} GUESTS / {table_count} TABLES")
    print("=" * 65)

    request = generate_request(guest_count, table_count)

    total_capacity = sum(t.capacity for t in request.tables)

    accessible_guests = sum(
        g.requiresAccessibleSeating for g in request.guests
    )

    accessible_capacity = sum(
        t.capacity for t in request.tables if t.accessible
    )

    print("Total capacity:", total_capacity)
    print("Accessible guests:", accessible_guests)
    print("Accessible capacity:", accessible_capacity)
    print("Constraints:", len(request.constraints))

    start = time.perf_counter()

    try:
        result = optimizer.optimize(request)
    except Exception as error:
        elapsed = time.perf_counter() - start

        print("RESULT: EXCEPTION")
        print("Error:", str(error))
        print("Elapsed:", round(elapsed, 3), "seconds")

        return {
            "guests": guest_count,
            "status": "EXCEPTION",
            "seconds": elapsed,
            "valid": False,
        }

    elapsed = time.perf_counter() - start
    status = result.get("status", "UNKNOWN")

    print("\nSolver status:", status)
    print("Elapsed:", round(elapsed, 3), "seconds")
    print("Solver wall time:", result.get("wallTime", "N/A"))
    print("Branches:", result.get("branches", "N/A"))
    print("Conflicts:", result.get("conflicts", "N/A"))

    if status not in ("OPTIMAL", "FEASIBLE"):
        print("No feasible solution returned.")

        return {
            "guests": guest_count,
            "status": status,
            "seconds": elapsed,
            "valid": False,
        }

    assignments = result.get("assignments", [])

    errors, occupancy = validate_solution(
        request,
        assignments,
    )

    print("\nAssigned guests:", len(assignments))
    print("Unique occupied tables:", len(occupancy))

    if errors:
        print("VALIDATION: FAILED")

        for error in errors[:20]:
            print("-", error)

        return {
            "guests": guest_count,
            "status": status,
            "seconds": elapsed,
            "valid": False,
        }

    print("VALIDATION: PASSED")
    print("Guest uniqueness: PASSED")
    print("Table capacity: PASSED")
    print("Accessibility: PASSED")
    print("Hard constraints: PASSED")

    return {
        "guests": guest_count,
        "status": status,
        "seconds": elapsed,
        "valid": True,
    }


# =====================================================
# RUN ALL BENCHMARKS
# =====================================================

def main():
    results = []

    for guest_count, table_count in BENCHMARKS:
        result = run_benchmark(guest_count, table_count)
        results.append(result)

        # Stop scaling if a smaller benchmark cannot produce
        # a valid arrangement. This makes the bottleneck clear.
        if not result["valid"]:
            print(
                "\nStopping benchmark progression because "
                "the current size did not pass."
            )
            break

    print("\n" + "=" * 65)
    print("FINAL PERFORMANCE REPORT")
    print("=" * 65)

    print(
        f"{'Guests':<12}"
        f"{'Status':<16}"
        f"{'Seconds':<14}"
        f"{'Validation':<12}"
    )

    for result in results:
        print(
            f"{result['guests']:<12}"
            f"{result['status']:<16}"
            f"{result['seconds']:<14.3f}"
            f"{'PASSED' if result['valid'] else 'FAILED':<12}"
        )

    passed = all(result["valid"] for result in results)

    print("\nOverall benchmark:", "PASSED" if passed else "NEEDS WORK")


if __name__ == "__main__":
    main()
