import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "./login-form";

vi.mock("@/features/auth/actions", () => ({
  signInAction: vi.fn(async () => ({})),
}));

describe("LoginForm", () => {
  it("accepts an email address containing @", async () => {
    const user = userEvent.setup();
    render(<LoginForm nextPath="/" />);

    const emailInput = screen.getByRole("textbox", { name: "Email" });
    await user.type(emailInput, "studio@example.com");

    expect(emailInput).toHaveValue("studio@example.com");
    expect(emailInput).toHaveAttribute("inputmode", "email");
  });
});
