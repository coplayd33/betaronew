import { page } from "vitest/browser";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import Page from "./+page.svelte";

describe("Home Page", () => {
  it("renders the Khmer learning message", async () => {
    render(Page);

    const heading = page.getByRole("heading", { level: 1 });
    await expect.element(heading).toBeInTheDocument();
    await expect.element(heading).toHaveTextContent(/រៀន/);
  });

  it("exposes the course search controls", async () => {
    render(Page);

    const searchbox = page.getByRole("textbox", { name: /ស្វែងរកវគ្គសិក្សា/ });
    const submitButton = page.getByRole("button", { name: /ស្វែងរក/ });

    await expect.element(searchbox).toBeInTheDocument();
    await expect.element(submitButton).toBeInTheDocument();
  });
});
