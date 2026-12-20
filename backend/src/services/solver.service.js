
class SolverService {
  async optimizeSeating(payload) {
    const solverUrl = process.env.SOLVER_URL;

    if (!solverUrl) {
      const error = new Error("SOLVER_URL is not configured");
      error.statusCode = 500;
      throw error;
    }

    try {
      const response = await fetch(`${solverUrl}/optimize`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),

        // Python allows 30 seconds; leave time for response handling.
        signal: AbortSignal.timeout(40000),
      });

      let result;

      try {
        result = await response.json();
      } catch {
        const error = new Error(
          "Invalid JSON response from seating optimizer"
        );
        error.statusCode = 502;
        throw error;
      }

      if (!response.ok) {
        const detail = result.detail;

        const message = Array.isArray(detail)
          ? detail
              .map((item) => {
                const location = item.loc?.join(" -> ") || "unknown";
                return `${location}: ${item.msg}`;
              })
              .join("; ")
          : typeof detail === "string"
            ? detail
            : JSON.stringify(
                detail || "Seating optimization failed"
              );

        const error = new Error(message);
        error.statusCode =
          response.status === 422 ? 422 : 502;

        throw error;
      }

      if (!result.success || !result.data) {
        const error = new Error(
          "Invalid response from seating optimizer"
        );
        error.statusCode = 502;
        throw error;
      }

      const validStatuses = ["OPTIMAL", "FEASIBLE"];

      if (!validStatuses.includes(result.data.status)) {
        const error = new Error(
          result.data.message ||
            `Solver returned status: ${result.data.status}`
        );

        error.statusCode =
          result.data.status === "INFEASIBLE" ? 422 : 503;

        throw error;
      }

      if (!Array.isArray(result.data.assignments)) {
        const error = new Error(
          "Solver returned invalid assignments"
        );
        error.statusCode = 502;
        throw error;
      }

      return result.data;
    } catch (error) {
      if (error.name === "TimeoutError") {
        const timeoutError = new Error(
          "Seating optimizer timed out. Please try again."
        );
        timeoutError.statusCode = 504;
        throw timeoutError;
      }

      if (error.name === "TypeError") {
        const connectionError = new Error(
          "Unable to connect to seating optimizer. Check whether Python is running."
        );
        connectionError.statusCode = 503;
        throw connectionError;
      }

      throw error;
    }
  }
}

export default new SolverService();
