
from collections import defaultdict

from ortools.sat.python import cp_model

from app.config import (
    SOFT_WEIGHTS,
    PRIORITY_MULTIPLIERS,
    BALANCE_WEIGHT,
)

from app.validator import validate_assignments


class SeatingOptimizer:

    REFINEMENT_TIME_LIMIT = 20
    NUM_SEARCH_WORKERS = 8
    REFINEMENT_GUEST_LIMIT = 500

    # =====================================================
    # 1. GREEDY INITIAL SEATING
    # =====================================================

    def _build_greedy_hint(self, request):

        guests = request.guests
        tables = request.tables

        guest_map = {
            guest.guestId: guest for guest in guests
        }

        parent = {
            guest.guestId: guest.guestId for guest in guests
        }

        def find(value):
            while parent[value] != value:
                parent[value] = parent[parent[value]]
                value = parent[value]
            return value

        def union(a, b):
            root_a = find(a)
            root_b = find(b)

            if root_a != root_b:
                parent[root_b] = root_a

        hard_apart = []

        # Build together-groups.
        for constraint in request.constraints:

            if constraint.priority != "HARD":
                continue

            ids = constraint.guestIds

            if constraint.constraintType == "MUST_SIT_TOGETHER":
                for guest_id in ids[1:]:
                    union(ids[0], guest_id)

            elif constraint.constraintType == "CANNOT_SIT_TOGETHER":
                hard_apart.append(ids)

        groups = defaultdict(list)

        for guest in guests:
            groups[find(guest.guestId)].append(guest.guestId)

        group_members = list(groups.values())

        guest_to_group = {}

        for index, members in enumerate(group_members):
            for guest_id in members:
                guest_to_group[guest_id] = index

        group_count = len(group_members)

        group_sizes = [
            len(members) for members in group_members
        ]

        group_requires_access = [
            any(
                guest_map[guest_id].requiresAccessibleSeating
                for guest_id in members
            )
            for members in group_members
        ]

        # Build apart-conflict graph.
        conflicts = [
            set() for _ in range(group_count)
        ]

        for ids in hard_apart:

            involved = {
                guest_to_group[guest_id]
                for guest_id in ids
            }

            if len(involved) == 1:
                print("Greedy conflict: same group must sit together and apart.")
                return None

            for a in involved:
                conflicts[a].update(involved - {a})

        # Check total capacity.
        if sum(table.capacity for table in tables) < len(guests):
            return None

        # Check accessible capacity.
        accessible_capacity = sum(
            table.capacity
            for table in tables
            if table.accessible
        )

        accessible_guest_count = sum(
            guest.requiresAccessibleSeating
            for guest in guests
        )

        if accessible_capacity < accessible_guest_count:
            return None

        # Order groups by difficulty.
        order = sorted(
            range(group_count),
            key=lambda index: (
                group_requires_access[index],
                len(conflicts[index]),
                group_sizes[index],
            ),
            reverse=True,
        )

        occupancy = {
            table.tableId: 0 for table in tables
        }

        table_groups = {
            table.tableId: set() for table in tables
        }

        group_assignment = {}

        # Place each group.
        for group_index in order:

            size = group_sizes[group_index]

            needs_access = group_requires_access[group_index]

            candidates = []

            for table in tables:

                table_id = table.tableId

                if needs_access and not table.accessible:
                    continue

                if occupancy[table_id] + size > table.capacity:
                    continue

                if conflicts[group_index].intersection(
                    table_groups[table_id]
                ):
                    continue

                projected_fill = (
                    occupancy[table_id] + size
                ) / table.capacity

                candidates.append(
                    (projected_fill, table_id)
                )

            if not candidates:
                print(
                    "Greedy placement failed for group:",
                    group_index,
                )
                return None

            candidates.sort()

            selected_table = candidates[0][1]

            group_assignment[group_index] = selected_table

            occupancy[selected_table] += size

            table_groups[selected_table].add(group_index)

        assignments = []

        for group_index, members in enumerate(group_members):

            table_id = group_assignment[group_index]

            for guest_id in members:
                assignments.append({
                    "guestId": guest_id,
                    "tableId": table_id,
                })

        valid, errors, _ = validate_assignments(
            request,
            assignments,
        )

        if not valid:
            print("Greedy validation failed:", errors[:10])
            return None

        print(
            f"Greedy initial arrangement constructed: "
            f"{len(assignments)} guests"
        )

        return assignments

    # =====================================================
    # 2. BUILD CP-SAT MODEL
    # =====================================================

    def _build_model(self, request):

        guests = request.guests
        tables = request.tables

        guest_ids = [g.guestId for g in guests]
        table_ids = [t.tableId for t in tables]

        model = cp_model.CpModel()

        x = {}

        # Decision variables.
        for guest in guests:

            for table in tables:

                variable = model.NewBoolVar(
                    f"x_{guest.guestId}_{table.tableId}"
                )

                if (
                    guest.requiresAccessibleSeating
                    and not table.accessible
                ):
                    model.Add(variable == 0)

                x[(guest.guestId, table.tableId)] = variable

        # Every guest exactly once.
        for guest_id in guest_ids:

            model.Add(
                sum(
                    x[(guest_id, table_id)]
                    for table_id in table_ids
                ) == 1
            )

        # Table capacity.
        for table in tables:

            model.Add(
                sum(
                    x[(guest_id, table.tableId)]
                    for guest_id in guest_ids
                ) <= table.capacity
            )

        # Hard constraints.
        for constraint in request.constraints:

            if constraint.priority != "HARD":
                continue

            ids = constraint.guestIds

            if constraint.constraintType == "MUST_SIT_TOGETHER":

                first_guest = ids[0]

                for guest_id in ids[1:]:

                    for table_id in table_ids:

                        model.Add(
                            x[(guest_id, table_id)]
                            == x[(first_guest, table_id)]
                        )

            elif constraint.constraintType == "CANNOT_SIT_TOGETHER":

                for table_id in table_ids:

                    model.Add(
                        sum(
                            x[(guest_id, table_id)]
                            for guest_id in ids
                        ) <= 1
                    )

        return model, x, guest_ids, table_ids

    # =====================================================
    # 3. SOFT OBJECTIVE
    # =====================================================

    def _add_soft_objective(
        self,
        model,
        x,
        request,
        guest_ids,
        table_ids,
    ):

        objective_terms = []

        tables = request.tables
        guests = request.guests

        for index, constraint in enumerate(request.constraints):

            if constraint.priority != "SOFT":
                continue

            ids = constraint.guestIds

            multiplier = PRIORITY_MULTIPLIERS[
                constraint.preferencePriority
            ]

            constraint_type = constraint.constraintType

            if constraint_type == "MUST_SIT_TOGETHER":

                for table_id in table_ids:

                    same_table = model.NewBoolVar(
                        f"soft_together_{index}_{table_id}"
                    )

                    for guest_id in ids:

                        model.Add(
                            same_table <= x[(guest_id, table_id)]
                        )

                    model.Add(
                        same_table >=
                        sum(
                            x[(guest_id, table_id)]
                            for guest_id in ids
                        ) - len(ids) + 1
                    )

                    objective_terms.append(
                        SOFT_WEIGHTS["MUST_SIT_TOGETHER"]
                        * multiplier
                        * same_table
                    )

            elif constraint_type == "CANNOT_SIT_TOGETHER":

                for i in range(len(ids)):

                    for j in range(i + 1, len(ids)):

                        guest1 = ids[i]
                        guest2 = ids[j]

                        for table_id in table_ids:

                            together = model.NewBoolVar(
                                f"soft_apart_{index}_{i}_{j}_{table_id}"
                            )

                            model.Add(
                                together <= x[(guest1, table_id)]
                            )

                            model.Add(
                                together <= x[(guest2, table_id)]
                            )

                            model.Add(
                                together >=
                                x[(guest1, table_id)]
                                + x[(guest2, table_id)] - 1
                            )

                            objective_terms.append(
                                -SOFT_WEIGHTS["CANNOT_SIT_TOGETHER"]
                                * multiplier
                                * together
                            )

            elif constraint_type == "PREFERRED_ZONE":

                for guest_id in ids:

                    for table in tables:

                        if table.zone == constraint.zone:

                            objective_terms.append(
                                SOFT_WEIGHTS["PREFERRED_ZONE"]
                                * multiplier
                                * x[(guest_id, table.tableId)]
                            )

            elif constraint_type == "PREFERRED_TABLE":

                for guest_id in ids:

                    if constraint.tableId in table_ids:

                        objective_terms.append(
                            SOFT_WEIGHTS["PREFERRED_TABLE"]
                            * multiplier
                            * x[(guest_id, constraint.tableId)]
                        )

        # Balance table occupancy.
        total_guests = len(guests)

        total_capacity = sum(
            table.capacity for table in tables
        )

        if total_capacity > 0:

            for table in tables:

                occupancy = sum(
                    x[(guest_id, table.tableId)]
                    for guest_id in guest_ids
                )

                deviation = model.NewIntVar(
                    0,
                    total_guests * total_capacity,
                    f"deviation_{table.tableId}",
                )

                model.AddAbsEquality(
                    deviation,
                    occupancy * total_capacity
                    - total_guests * table.capacity,
                )

                objective_terms.append(
                    -BALANCE_WEIGHT * deviation
                )

        if objective_terms:
            model.Maximize(sum(objective_terms))

    # =====================================================
    # 4. EXTRACT ASSIGNMENTS
    # =====================================================

    def _extract_assignments(
        self,
        solver,
        x,
        guest_ids,
        table_ids,
    ):

        assignments = []

        for guest_id in guest_ids:

            for table_id in table_ids:

                if solver.Value(x[(guest_id, table_id)]) == 1:

                    assignments.append({
                        "guestId": guest_id,
                        "tableId": table_id,
                    })

        return assignments

    # =====================================================
    # 5. CP-SAT SOLVE
    # =====================================================

    def _solve(self, model, time_limit, phase):

        solver = cp_model.CpSolver()

        solver.parameters.max_time_in_seconds = time_limit
        solver.parameters.num_search_workers = self.NUM_SEARCH_WORKERS

        print(f"\n========== {phase} ==========")

        status = solver.Solve(model)

        print("Status:", solver.StatusName(status))
        print("Wall time:", round(solver.WallTime(), 3))
        print("Branches:", solver.NumBranches())
        print("Conflicts:", solver.NumConflicts())

        return solver, status

    # =====================================================
    # 6. MAIN OPTIMIZATION
    # =====================================================

    def optimize(self, request):

        print("\n========== BUILDING INITIAL ARRANGEMENT ==========")

        # First try greedy construction.
        baseline_assignments = self._build_greedy_hint(request)

        # If greedy fails, use CP-SAT feasibility search.
        if baseline_assignments is None:

            print("Greedy placement unavailable. Using CP-SAT.")

            model, x, guest_ids, table_ids = self._build_model(request)

            feasibility_solver, feasibility_status = self._solve(
                model,
                30,
                "CP-SAT FEASIBILITY SEARCH",
            )

            if feasibility_status not in (
                cp_model.OPTIMAL,
                cp_model.FEASIBLE,
            ):

                return {
                    "status": feasibility_solver.StatusName(
                        feasibility_status
                    ),
                    "assignments": [],
                    "message": "No feasible seating arrangement was found.",
                    "wallTime": feasibility_solver.WallTime(),
                    "branches": feasibility_solver.NumBranches(),
                    "conflicts": feasibility_solver.NumConflicts(),
                }

            baseline_assignments = self._extract_assignments(
                feasibility_solver,
                x,
                guest_ids,
                table_ids,
            )

        # Validate baseline independently.
        valid, errors, metrics = validate_assignments(
            request,
            baseline_assignments,
        )

        if not valid:

            return {
                "status": "VALIDATION_FAILED",
                "assignments": [],
                "message": "Initial arrangement failed validation.",
                "validationErrors": errors,
                "validationMetrics": metrics,
            }

        print("\n========== BASELINE VALIDATION ==========")
        print("Valid:", valid)
        print("Metrics:", metrics)

        guest_count = len(request.guests)

        # Large weddings use the validated greedy solution.
        if guest_count > self.REFINEMENT_GUEST_LIMIT:

            print(
                "\nLarge wedding detected. "
                "Skipping expensive CP-SAT refinement."
            )

            return {
                "status": "FEASIBLE",
                "assignments": baseline_assignments,
                "objectiveValue": None,
                "bestObjectiveBound": None,
                "wallTime": 0,
                "branches": 0,
                "conflicts": 0,
                "optimizationMode": "GREEDY_VALIDATED",
                "validation": {
                    "passed": True,
                    "metrics": metrics,
                },
            }

        # Smaller weddings get CP-SAT refinement.
        print("\n========== BUILDING REFINEMENT MODEL ==========")

        model, x, guest_ids, table_ids = self._build_model(request)

        baseline_lookup = {
            (item["guestId"], item["tableId"])
            for item in baseline_assignments
        }

        for guest_id in guest_ids:

            for table_id in table_ids:

                model.AddHint(
                    x[(guest_id, table_id)],
                    1 if (guest_id, table_id) in baseline_lookup else 0,
                )

        self._add_soft_objective(
            model,
            x,
            request,
            guest_ids,
            table_ids,
        )

        optimization_solver, optimization_status = self._solve(
            model,
            self.REFINEMENT_TIME_LIMIT,
            "CP-SAT PREFERENCE REFINEMENT",
        )

        if optimization_status in (
            cp_model.OPTIMAL,
            cp_model.FEASIBLE,
        ):

            assignments = self._extract_assignments(
                optimization_solver,
                x,
                guest_ids,
                table_ids,
            )

            final_status = optimization_solver.StatusName(
                optimization_status
            )

            objective_value = optimization_solver.ObjectiveValue()
            best_bound = optimization_solver.BestObjectiveBound()
            wall_time = optimization_solver.WallTime()
            branches = optimization_solver.NumBranches()
            conflicts = optimization_solver.NumConflicts()

            optimization_mode = "CP_SAT_REFINED"

        else:

            print(
                "Refinement did not return a solution. "
                "Keeping validated baseline."
            )

            assignments = baseline_assignments

            final_status = "FEASIBLE"
            objective_value = None
            best_bound = None
            wall_time = optimization_solver.WallTime()
            branches = optimization_solver.NumBranches()
            conflicts = optimization_solver.NumConflicts()

            optimization_mode = "GREEDY_FALLBACK"

        # Final independent validation.
        valid, errors, metrics = validate_assignments(
            request,
            assignments,
        )

        print("\n========== FINAL VALIDATION ==========")
        print("Valid:", valid)
        print("Metrics:", metrics)

        if not valid:

            return {
                "status": "VALIDATION_FAILED",
                "assignments": [],
                "message": "Final arrangement failed validation.",
                "validationErrors": errors,
                "validationMetrics": metrics,
            }

        return {
            "status": final_status,
            "assignments": assignments,
            "objectiveValue": objective_value,
            "bestObjectiveBound": best_bound,
            "wallTime": wall_time,
            "branches": branches,
            "conflicts": conflicts,
            "optimizationMode": optimization_mode,
            "validation": {
                "passed": True,
                "metrics": metrics,
            },
        }


seating_optimizer = SeatingOptimizer()
