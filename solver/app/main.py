
from fastapi import FastAPI, HTTPException

from app.models import OptimizationRequest
from app.optimizer import seating_optimizer

app = FastAPI(
    title="Shaadi Seating Optimizer",
    description="Wedding seating optimization engine",
    version="1.1.0",
)


@app.get("/health")
def health_check():
    return {
        "success": True,
        "message": "Seating optimizer is running",
    }


@app.post("/optimize")
def optimize_seating(request: OptimizationRequest):
    try:
        result = seating_optimizer.optimize(request)

        if result["status"] == "INFEASIBLE":
            raise HTTPException(
                status_code=422,
                detail=result["message"],
            )

        if result["status"] == "VALIDATION_FAILED":
            raise HTTPException(
                status_code=500,
                detail={
                    "message": result["message"],
                    "errors": result.get("validationErrors", []),
                },
            )

        if result["status"] == "MODEL_INVALID":
            raise HTTPException(
                status_code=500,
                detail=result["message"],
            )

        if result["status"] == "UNKNOWN":
            raise HTTPException(
                status_code=504,
                detail=result["message"],
            )

        return {
            "success": True,
            "data": result,
        }

    except HTTPException:
        raise

    except Exception:
        # Keep internal exception details out of public API responses.
        raise HTTPException(
            status_code=500,
            detail="An unexpected optimizer error occurred.",
        )
