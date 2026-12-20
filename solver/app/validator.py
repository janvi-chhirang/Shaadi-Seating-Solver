
def validate_assignments(request, assignments):
    """
    Independently validates a seating solution.

    Returns:
        (is_valid, errors, metrics)
    """

    errors = []

    guests = {guest.guestId: guest for guest in request.guests}
    tables = {table.tableId: table for table in request.tables}

    guest_ids = [item.get("guestId") for item in assignments]
    table_ids = [item.get("tableId") for item in assignments]

    # 1. Check duplicate assignments.
    if len(guest_ids) != len(set(guest_ids)):
        errors.append("A guest has been assigned more than once.")

    # 2. Check missing and unknown guests.
    assigned_set = set(guest_ids)
    expected_set = set(guests)

    missing = expected_set - assigned_set
    unknown = assigned_set - expected_set

    if missing:
        errors.append(f"{len(missing)} guests have not been assigned.")

    if unknown:
        errors.append("Assignments contain unknown guest IDs.")

    # 3. Check unknown tables.
    unknown_tables = set(table_ids) - set(tables)

    if unknown_tables:
        errors.append("Assignments reference unknown tables.")

    # Continue only with assignments referencing known guests and tables.
    guest_to_table = {}

    for assignment in assignments:
        guest_id = assignment.get("guestId")
        table_id = assignment.get("tableId")

        if guest_id in guests and table_id in tables:
            guest_to_table[guest_id] = table_id

    # 4. Check table capacities.
    table_counts = {table_id: 0 for table_id in tables}

    for table_id in guest_to_table.values():
        table_counts[table_id] += 1

    for table_id, count in table_counts.items():
        capacity = tables[table_id].capacity

        if count > capacity:
            errors.append(
                f"Table {table_id} exceeds capacity: "
                f"{count}/{capacity}."
            )

    # 5. Check accessibility.
    for guest_id, table_id in guest_to_table.items():
        guest = guests[guest_id]
        table = tables[table_id]

        if guest.requiresAccessibleSeating and not table.accessible:
            errors.append(
                f"Guest {guest_id} requires accessible seating "
                f"but was assigned to table {table_id}."
            )

    # 6. Check hard constraints.
    for constraint in request.constraints:
        if constraint.priority != "HARD":
            continue

        assigned_tables = [
            guest_to_table[guest_id]
            for guest_id in constraint.guestIds
            if guest_id in guest_to_table
        ]

        if len(assigned_tables) != len(constraint.guestIds):
            continue

        if constraint.constraintType == "MUST_SIT_TOGETHER":
            if len(set(assigned_tables)) != 1:
                errors.append(
                    "MUST_SIT_TOGETHER constraint violated for guests: "
                    + ", ".join(constraint.guestIds)
                )

        elif constraint.constraintType == "CANNOT_SIT_TOGETHER":
            if len(set(assigned_tables)) != len(assigned_tables):
                errors.append(
                    "CANNOT_SIT_TOGETHER constraint violated for guests: "
                    + ", ".join(constraint.guestIds)
                )

    metrics = {
        "totalGuests": len(guests),
        "assignedGuests": len(guest_to_table),
        "uniqueAssignedGuests": len(set(guest_ids)),
        "totalTables": len(tables),
        "tableOccupancy": table_counts,
        "validationErrors": len(errors),
    }

    return len(errors) == 0, errors, metrics
