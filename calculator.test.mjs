import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");

assert.equal(/\beval\s*\(/.test(html), false, "source must not call eval()");
assert.equal(/\bnew\s+Function\b|\bFunction\s*\(/.test(html), false, "source must not use Function constructor");

const scriptMatch = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/i);
assert.ok(scriptMatch, "index.html must include one executable script block");

const context = {
  window: {
    addEventListener() {},
  },
  console,
};

vm.createContext(context);
vm.runInContext(scriptMatch[1], context, { filename: "index.html" });

const core = context.window.CalculatorCore;
assert.ok(core, "CalculatorCore test API must be exposed on window");

const theme = context.window.ThemeCore;
assert.ok(theme, "ThemeCore test API must be exposed on window");
assert.ok(html.includes('class="theme-palette"'), "index.html must include a top-right theme palette");
assert.deepEqual(
  Array.from(theme.getThemeNames()),
  ["sky", "azure", "cobalt", "navy", "orange", "green", "black"],
  "theme switcher should expose the available themes",
);
assert.equal(theme.getTheme("azure").blue, "#248cf0");
assert.equal(theme.getTheme("orange").blue, "#f28a1d");
assert.equal(theme.getTheme("green").blue, "#22a06b");
assert.equal(theme.getTheme("black").blue, "#30343b");
assert.equal(theme.getTheme("unknown").blue, "#2f7fda");

const cases = [
  ["12+7", "19"],
  ["8*3-4", "20"],
  ["18/3+2", "8"],
  ["2+3*4", "14"],
  ["(2+3)*4", "20"],
  ["0.1+0.2", "0.3"],
  ["5.5*2", "11"],
  ["12/-3", "-4"],
  ["10%", "0.1"],
  ["50+10%", "50.1"],
];

for (const [expression, expected] of cases) {
  assert.equal(core.evaluateExpression(expression), expected, expression);
}

assert.equal(core.toggleSign("42"), "-42");
assert.equal(core.toggleSign("-42"), "42");
assert.equal(core.toggleSign("5+42"), "5+-42");
assert.equal(core.percent("50"), "0.5");

assert.throws(() => core.evaluateExpression("4/0"), /Cannot divide by zero/);
assert.throws(() => core.evaluateExpression("1++2"), /Invalid expression/);
