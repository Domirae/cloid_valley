import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("첫 화면은 마을 캔버스 위에 타이틀을 그린다", () => {
  render(<Home />);

  expect(screen.getByRole("img", { name: /클로이드밸리 마을/ })).toBeInTheDocument();
  const toggle = screen.getByRole("button", { name: "모바일 모드" });
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(screen.queryByRole("group", { name: "모바일 조작" })).not.toBeInTheDocument();

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-pressed", "true");
  for (const name of ["위", "아래", "왼쪽", "오른쪽", "스페이스"]) {
    expect(screen.getByRole("button", { name })).toBeInTheDocument();
  }

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(screen.queryByRole("group", { name: "모바일 조작" })).not.toBeInTheDocument();
});
