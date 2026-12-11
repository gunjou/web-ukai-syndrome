import { parseJam } from "./DatePicker";

test("parseJam menerima berbagai ketikan jam", () => {
  expect(parseJam("8")).toBe("08:00");
  expect(parseJam("830")).toBe("08:30");
  expect(parseJam("1330")).toBe("13:30");
  expect(parseJam("13:30")).toBe("13:30");
  expect(parseJam("13.05")).toBe("13:05");
  expect(parseJam("7:5")).toBe("07:05");
  expect(parseJam("")).toBe("");
  expect(parseJam("2400")).toBeNull();
  expect(parseJam("12:60")).toBeNull();
  expect(parseJam("ab")).toBeNull();
});
