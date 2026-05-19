import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useDashboardStore } from "../store/dashboard-store";
import { DashboardPage } from "./DashboardPage";
import { SignInPage } from "./SignInPage";
import { SignUpPage } from "./SignUpPage";

const getTokenMock = vi.fn<() => Promise<string | null>>();
const useUserMock = vi.fn();

vi.mock("@clerk/clerk-react", () => ({
  SignIn: () => <div data-testid="clerk-sign-in">sign-in</div>,
  SignUp: () => <div data-testid="clerk-sign-up">sign-up</div>,
  UserButton: () => <div data-testid="clerk-user-button" />,
  useAuth: () => ({ getToken: getTokenMock }),
  useUser: () => useUserMock(),
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("auth and profile flow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useDashboardStore.setState({ activeSection: "settings" });
    getTokenMock.mockResolvedValue("test-token");
    useUserMock.mockReturnValue({
      user: {
        primaryEmailAddress: {
          emailAddress: "new.user@example.com",
        },
      },
    });
  });

  it("renders sign-in page", () => {
    render(<SignInPage />);
    expect(screen.getByTestId("clerk-sign-in")).toBeInTheDocument();
  });

  it("renders sign-up page", () => {
    render(<SignUpPage />);
    expect(screen.getByTestId("clerk-sign-up")).toBeInTheDocument();
  });

  it("syncs the authenticated user and saves GitHub username", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "user_1" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ githubUsername: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            repositoryCount: 0,
            notificationCount: 0,
            cronSuccessRate: 100,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ githubUsername: "octocat" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    vi.stubGlobal("fetch", fetchMock);

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:4000/users/sync",
        expect.objectContaining({
          method: "PUT",
        }),
      );
    });

    const input = await screen.findByPlaceholderText("e.g. octocat");
    const saveButton = screen.getByRole("button", { name: "Save" });
    const user = userEvent.setup();

    await user.clear(input);
    await user.type(input, "octocat");
    await user.click(saveButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:4000/users/me/github-username",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ githubUsername: "octocat" }),
        }),
      );
    });

    expect(screen.getByText("GitHub username saved successfully!")).toBeInTheDocument();
  });
});
