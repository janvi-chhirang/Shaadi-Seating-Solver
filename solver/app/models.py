
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class Guest(BaseModel):
    guestId: str
    name: str
    familyId: str | None = None
    requiresAccessibleSeating: bool = False


class Table(BaseModel):
    tableId: str
    tableNumber: int = Field(gt=0)
    capacity: int = Field(gt=0)
    zone: Literal["FAMILY", "FRIENDS", "VIP", "GENERAL"]
    accessible: bool = False



class Constraint(BaseModel):
    constraintType: Literal[
        "MUST_SIT_TOGETHER",
        "CANNOT_SIT_TOGETHER",
        "PREFERRED_ZONE",
        "PREFERRED_TABLE",
    ]

    guestIds: list[str] = Field(min_length=1)

    priority: Literal["HARD", "SOFT"] = "HARD"

    preferencePriority: Literal[
        "HIGH", "MEDIUM", "LOW"
    ] = "MEDIUM"

    zone: str | None = None
    tableId: str | None = None

class OptimizationRequest(BaseModel):
    guests: list[Guest] = Field(min_length=1)
    tables: list[Table] = Field(min_length=1)
    constraints: list[Constraint] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_references(self):
        guest_ids = [guest.guestId for guest in self.guests]
        table_ids = [table.tableId for table in self.tables]

        if len(guest_ids) != len(set(guest_ids)):
            raise ValueError("Duplicate guest IDs found")

        if len(table_ids) != len(set(table_ids)):
            raise ValueError("Duplicate table IDs found")

        if sum(table.capacity for table in self.tables) < len(self.guests):
            raise ValueError("Total table capacity is insufficient")

        # Validate accessible seating capacity
        accessible_guest_count = sum(
            1 for guest in self.guests
            if guest.requiresAccessibleSeating
        )

        accessible_capacity = sum(
            table.capacity for table in self.tables
            if table.accessible
        )

        if accessible_capacity < accessible_guest_count:
            raise ValueError(
                "Not enough accessible seating capacity for guests who require it"
            )

        guest_id_set = set(guest_ids)
        table_id_set = set(table_ids)

        for constraint in self.constraints:
            if len(constraint.guestIds) != len(set(constraint.guestIds)):
                raise ValueError("Duplicate guest IDs in constraint")

            if not set(constraint.guestIds).issubset(guest_id_set):
                raise ValueError("Constraint references an unknown guest")

            if constraint.constraintType in (
                "MUST_SIT_TOGETHER",
                "CANNOT_SIT_TOGETHER",
            ) and len(constraint.guestIds) < 2:
                raise ValueError(
                    "Together/apart constraints need at least 2 guests"
                )

            if (
                constraint.constraintType == "PREFERRED_ZONE"
                and constraint.zone not in (
                    "FAMILY", "FRIENDS", "VIP", "GENERAL"
                )
            ):
                raise ValueError("PREFERRED_ZONE requires a valid zone")

            if (
                constraint.constraintType == "PREFERRED_TABLE"
                and constraint.tableId not in table_id_set
            ):
                raise ValueError("PREFERRED_TABLE references an unknown table")

        return self
