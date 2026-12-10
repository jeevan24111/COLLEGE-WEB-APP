import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AttendanceProgress } from "@/components/attendance/AttendanceProgress";

describe("AttendanceProgress component", () => {
  it("renders accessible shortage label when below threshold", () => {
    render(<AttendanceProgress attended={18} total={25} threshold={75} />);
    expect(screen.getByText("72%")).toBeInTheDocument();
    expect(screen.getByText("Shortage (< 75%)")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "72");
  });

  it("renders neutral state when zero classes are held", () => {
    render(<AttendanceProgress attended={0} total={0} threshold={75} />);
    expect(screen.getByText("No classes yet")).toBeInTheDocument();
  });
});

