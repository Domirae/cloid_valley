import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("첫 화면은 타이틀 없이 바로 마을 게임 화면을 보여준다", () => {
  render(<Home />);

  expect(screen.getByRole("img", { name: /클로이드밸리 마을/ })).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
