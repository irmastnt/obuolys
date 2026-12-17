import { render } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const success = vi.hoisted(() => vi.fn());
const warning = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { success, warning } }));

const replace = vi.hoisted(() => vi.fn());
const search = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/deals",
  useSearchParams: () => new URLSearchParams(search.value),
}));

import { NoticeToast } from "@/components/app/notice-toast";

beforeEach(() => {
  vi.clearAllMocks();
  search.value = "";
});

describe("NoticeToast", () => {
  it("shows the fixed text for a known notice and removes it from the address", () => {
    search.value = "notice=password-changed";
    render(<NoticeToast />);
    expect(success).toHaveBeenCalledTimes(1);
    expect(success.mock.calls[0][0]).toBe("Slaptažodis pakeistas.");
    expect(replace).toHaveBeenCalledWith("/deals");
  });

  it("warns when other devices may still be signed in", () => {
    search.value = "notice=password-changed-sessions-kept";
    render(<NoticeToast />);
    expect(warning).toHaveBeenCalledTimes(1);
    expect(warning.mock.calls[0][0]).toBe(
      "Slaptažodis pakeistas, bet kituose įrenginiuose paskyra gali likti prijungta.",
    );
    expect(success).not.toHaveBeenCalled();
  });

  it("never shows text taken from the address", () => {
    search.value = "notice=<img src=x onerror=alert(1)>";
    render(<NoticeToast />);
    expect(success).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("does nothing without a notice", () => {
    render(<NoticeToast />);
    expect(success).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("ignores keys inherited from plain objects", () => {
    search.value = "notice=toString";
    render(<NoticeToast />);
    expect(success).not.toHaveBeenCalled();
  });

  it("renders nothing on the page", () => {
    search.value = "notice=password-changed";
    const { container } = render(<NoticeToast />);
    expect(container).toBeEmptyDOMElement();
  });
});
