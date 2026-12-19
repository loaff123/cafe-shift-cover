# Café shifts

**[Try the interactive demo](https://loaff123.github.io/cafe-shift-cover/)** · [Mobile screenshot](docs/mobile.png) · [简体中文](#简体中文)

**Leo can cover Mia on Saturday from 7 to 11 am.** One shift changes, two people are affected and the week's scheduled wages rise by **A$16**. The other 45 assignments stay in place.

![Weekly roster for a Melbourne café with Leo covering Mia's Saturday morning shift](docs/covered.png)

## Try a sick call

1. Choose **Call in sick** to remove Mia. The board shows the open barista seat and names a possible replacement.
2. Choose **Find cover**. Compare **Original** with **Updated**. On mobile, selecting a day keeps both views aligned.
3. Choose **No cover** to make all five baristas unavailable on Saturday morning. Three of four seats remain filled. The one empty seat needs a barista. A fourth unqualified person would leave the shift invalid.
4. Select a name for availability, rate and weekly limits. **Export CSV** downloads either validated roster or their change log. **Reset** restores the original scenario.

The interface starts in English. **中文** preserves the current scenario, day and comparison. Use Tab and Enter or Space for controls, arrow keys in the scenario selector and Escape in the export menu or staff dialog. The pause button stops motion. Skill icons accompany each colour.

[Opening desktop view](docs/desktop.png) · [Verification notes](docs/checks.md)

## What was built and measured

This project pairs a Python optimiser with a React and TypeScript roster. The UI reads [cached scenarios](src/scenarios.json) generated offline from the [fictional staff file](roster/model.py). The browser needs no backend, API key or account. A simulated absence changes which result is shown. The page does not run a fresh search or edit real records.

| Case | CP-SAT status | Filled | Staff hours | Wages | Uncovered |
|---|---|---:|---:|---:|---|
| Original | OPTIMAL | 46/46 | 184 | A$5,320 | None |
| Mia absent, Leo covers | OPTIMAL | 46/46 | 184 | A$5,336 | None |
| No baristas available Saturday morning | INFEASIBLE | No solution | — | — | Saturday morning |
| Greedy original | Baseline incomplete | 45/46 | 180 | — | Sunday morning |

The weekly requirement is 10 weekday shifts × 3 people + 4 weekend shifts × 4 people = 46 assignments. Four hours each gives 184 hours. At slot 10, the CSV removes Mia's 12,000 cents and adds Leo's 13,600 cents. An independent check using just the two hourly rates and times gives **(3,400 − 3,000) × (11 − 7) = 1,600 cents**. The missing seat before repair has no comparable weekly wage.

### Rules and evidence

- **Assumed inputs.** A fictional Melbourne café has 15 staff for 13–19 July 2026, with shifts at 07:00–11:00 and 16:00–20:00 local time. The fixture supplies IDs, primary skills, availability, hourly rates in AUD cents, targets and caps. Only barista qualification is mandatory. No external employee, wage or customer data is used.
- **Hard constraints.** The [CP-SAT model](roster/solve.py) uses a Boolean per person, day and shift. It requires exact staffing, a barista on every shift, availability, no absences, at most one shift per day, the smaller of five and the personal weekly cap, and no morning after an evening. The Saturday pre-opening call freezes all ten shifts already started.
- **Objective order.** Minimise scheduled wages in cents, then total absolute deviations from individual shift targets. For repair, minimise the number of assignment changes first. Only a proven optimum becomes an equality constraint for the next objective. The initial deviation is 4 and the repaired deviation is 6.
- **Change counts.** Each assignment is a staff ID and shift pair. Set differences give one removal and one addition. Those two differences involve one unique shift and two unique people. Reordering an unchanged crew costs nothing.
- **Proof.** The cached stage records include status, value, lower bound and a 10-second limit per stage. The solver uses one worker and seed 0. OPTIMAL proves optimality. FEASIBLE has a solution without proof of optimality. INFEASIBLE proves no solution exists. UNKNOWN is inconclusive, including a timeout with no incumbent. The generator rejects unproved fixtures. The shortage has a null roster and wages, with the incomplete gap shown separately.
- **Baseline.** The [deterministic greedy method](roster/greedy.py) proceeds chronologically. It reserves the barista seat first and prefers non-baristas for the rest. Ties favour fewer remaining eligible slots, lower cost and then stable ID. It never backtracks. Both repairs start from the same optimised original. Greedy retains the unaffected assignments and also finds Leo.
- **Cross-checks.** The [independent validator](roster/validate.py) audits both methods. A tiny case enumerates all 625 candidate weeks before and after an absence. A cheaper repair changes a second shift and loses to the less disruptive one. The full greedy example shows why a missed seat alone cannot prove infeasibility.

The model uses illustrative straight-time rates. Leave pay, loadings, payroll, real employee records, authentication and compliance decisions are outside scope. Results apply only to this fixture and horizon.

## Reproduce

Use Python 3.12, Node 24 and pnpm 11.25.0. From the checkout root, run these commands in a POSIX shell. Dependency versions are pinned in [requirements.txt](requirements.txt), [package.json](package.json) and [pnpm-lock.yaml](pnpm-lock.yaml).

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip check
python -m unittest discover -s tests -v
python -m roster.generate --check
pnpm install --frozen-lockfile
pnpm test
pnpm build
```

Run `python -m roster.generate` to regenerate the checked-in scenarios. Use `pnpm dev` for development or `pnpm preview` to serve the compiled project at [the local project path](http://localhost:4173/cafe-shift-cover/). Stop the preview before running local browser tests.

```sh
pnpm exec playwright install chromium
pnpm test:e2e
CAPTURE=1 pnpm test:e2e
DEMO_URL=https://loaff123.github.io/cafe-shift-cover/ pnpm test:e2e
```

With Chromium already installed, skip the download and prefix the test command with `CHROMIUM_PATH="$(command -v chromium)"`. Local tests start a preview on port 4173. The live command includes the two public link round trips. CAPTURE writes the actual desktop and mobile screenshots into `docs/`.

### Static site

`pnpm build` type-checks the project and emits only the static site in `dist/`. It uses relative asset URLs, local fonts, icons, a custom SVG mascot and an `index.html` entry point. The intended GitHub Pages source is the root of the separate `gh-pages` branch, containing only that output. No workflow or paid service is required.

### Provenance and reuse

The staff fixture, solver, validation, change tracking, bilingual UI, exports, tests and illustrations were created for this project. For background see the [OR-Tools scheduling example](https://developers.google.com/optimization/scheduling/employee_scheduling) and [CP-SAT status guide](https://developers.google.com/optimization/cp/cp_solver). Original project materials are reserved to the repository owner. Ask before reusing or redistributing them. Third-party components retain their own licences, including the [bundled font, icon and runtime notices](public/THIRD-PARTY.txt).

## 简体中文

**[打开互动演示](https://loaff123.github.io/cafe-shift-cover/)** · [电脑截图](docs/desktop.png) · [手机截图](docs/mobile.png)

**周六早上 7 点到 11 点，Leo 可以替 Mia 上班。** 只改动 1 个班次，涉及 2 人。其余 45 人次不变。每周工资从 5,320 澳元增加到 5,336 澳元。按假设时薪独立复算，差额为（34 − 30）× 4 = **16 澳元**。

点击 **中文** 切换语言，当前情景、日期和对比视图都会保留。点击 **请病假** 查看空缺，再点击 **寻找替班**。可在 **原始排班** 和 **替班后** 之间切换。手机每次显示一天。选择 **无人可替班** 后，周六早班的 5 名咖啡师均不可用，4 个岗位中只有 3 人在岗，缺少 1 名咖啡师。此时没有有效排班，空缺不计为工资节省。点击姓名可查看班次、时薪和可用时间。可导出两份有效排班和变更记录，或点击 **重置** 重新开始。

### 模型和验证

数据来自虚构的墨尔本咖啡馆，包含 15 名员工的技能、可用时间、目标班次、每周上限和假设时薪。2026 年 7 月 13 日至 19 日每天有早晚两班，每班 4 小时。平日每班 3 人，周末每班 4 人，共 46 人次、184 工时。每班至少 1 名咖啡师，每人每天最多 1 班，每周不超过个人上限和 5 班，晚班次日不能排早班。

Python 与 OR-Tools CP-SAT 离线求解。先最小化工资，再最小化个人班次与目标的绝对偏差总和。请假后锁定已开始的 10 个班次，优先最小化增减人次。只有证实最优才锁定该目标。原始排班和替班结果均已证明最优。无人可替班时已证无解，求解超时本身不能证明无解。网页使用已验证的缓存结果，无需账号或服务器端求解。

独立校验器检查优化结果与贪心基线。贪心法在周日早班缺 1 人，但优化器找到了完整排班。另用微型案例分别穷举请假前后的 625 种安排。所有时薪和请假情景仅供演示，不用于实际发薪、病假计薪或合规判断。

按上方 [Reproduce](#reproduce) 中的命令安装依赖、复现结果和测试。用 `python -m roster.generate` 更新数据，`pnpm build` 构建静态网页，`pnpm preview` 本地预览。原始代码、虚构数据和插图等材料的权利由仓库所有者保留，复用或再发布前请先联系。第三方组件遵循各自的许可。
