import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("첫 화면은 마을 캔버스 위에 타이틀을 그린다", () => {
  render(<Home />);

  expect(screen.getByRole("img", { name: /클로이드밸리 마을/ })).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
