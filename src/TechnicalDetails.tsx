import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { data, days, money, sick, sub, delta } from './data'

export function TechnicalDetails({ lang }: { lang: 'en' | 'zh' }) {
  const zh = lang === 'zh'
  const objective: Record<string, string> = zh
    ? { changes: '增减人次', wages: '工资（分）', deviation: '目标偏差' }
    : { changes: 'Adds + removals', wages: 'Wages (cents)', deviation: 'Deviation' }
  const cases = [
    { title: zh ? '原始排班' : 'Original', result: data.normal, baseline: data.greedy },
    { title: zh ? '替班后' : 'Updated', result: data.cover, baseline: data.greedyCover },
    { title: zh ? '无人替班' : 'No cover', result: data.noCover, baseline: data.greedyNoCover },
  ]
  function slots(uncovered: number[]) {
    return (
      uncovered
        .map((s) => days[Math.floor(s / 2)][lang] + (s % 2 ? (zh ? '晚班' : ' PM') : zh ? '早班' : ' AM'))
        .join(', ') || '—'
    )
  }
  const equation = `(${money(sub.rate)} − ${money(sick.rate)}) × ${data.hoursPerShift} = ${money(delta)}`
  const changes = data.cover.changes
  return (
    <details className="details">
      <summary>
        <SlidersHorizontal size={18} />
        {zh ? '排班规则与求解结果' : 'Scheduling rules & solver results'}
        <span>
          <b>{zh ? '缓存情景' : 'Cached scenarios'}</b>
          <ChevronDown size={19} />
        </span>
      </summary>
      <div className="details-body">
        <section>
          <h3>{zh ? '模拟情景与假设' : 'Simulation & assumptions'}</h3>
          <p>
            {zh
              ? '墨尔本一家虚构的咖啡馆。可用时间、时薪和目标班次均为假设。每班 4 小时，平日每班 3 人，周末每班 4 人，至少 1 名咖啡师。每天最多 1 班，每周不超过个人上限或 5 班。晚班后次日不能排早班。'
              : 'This fictional Melbourne café uses assumed availability, hourly rates and targets. Each four-hour shift needs three staff on weekdays or four on weekends, including a barista. Staff work at most once a day and up to their personal cap or five shifts per week, whichever is lower. No morning follows an evening.'}
          </p>
          <p>
            {zh
              ? '周六开班前模拟请假，锁定周一至周五已开始的班次。工资只计算排班工时，不含病假工资或附加费。仅供演示，不可用于实际发薪或合规判断。'
              : 'The simulated call happens before Saturday opening. All Monday–Friday shifts are frozen. Wages cover scheduled time only, excluding leave pay and loadings. This is a demonstration with no payroll or compliance assessment.'}
          </p>
          <h3>{zh ? '替班变更' : 'The Saturday change'}</h3>
          <p>
            {sick.name} → {sub.name} · {equation}
          </p>
          <p>
            {zh
              ? `排班共 ${data.normal.assignments} 人次。增加 ${changes.additions.length} 人次，减少 ${changes.removals.length} 人次，涉及 ${changes.changedShifts.length} 个班次和 ${changes.affectedPeople.length} 名员工。全员缺席情景下周六早班缺少一名咖啡师，无有效排班。`
              : `Across ${data.normal.assignments} assignments, ${changes.additions.length} addition and ${changes.removals.length} removal affect ${changes.changedShifts.length} shift and ${changes.affectedPeople.length} different people. When every barista is unavailable, the Saturday morning gap remains open and no valid roster exists.`}
          </p>
          <h3>{zh ? '贪心法对照' : 'Greedy baseline'}</h3>
          <p>
            {zh
              ? '按时间顺序先排咖啡师，保留其他咖啡师。优先安排可选班次少的人，再比较时薪和员工编号。修复时从相同的原始排班出发。空缺不算节省。'
              : 'The baseline fills the barista seat first, preserving other baristas. It favours fewer remaining options, then lower rates and staff ID. Repairs start from the same original roster. Vacancies never count as savings.'}
          </p>
          <table>
            <thead>
              <tr>
                {(zh
                  ? ['情景', '人次', '缺人班次', '工资']
                  : ['Scenario', 'Filled', 'Uncovered', 'Wages']
                ).map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cases.map(({ title, baseline: b }) => (
                <tr key={title}>
                  <td>{title}</td>
                  <td>
                    {b.assignments}/{data.normal.assignments}
                  </td>
                  <td>{slots(b.uncovered)}</td>
                  <td>{b.wages === null ? '—' : money(b.wages)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h3>{zh ? '实测结果（已缓存）' : 'Measured results · Cached'}</h3>
          <p>
            {zh
              ? `离线运行 OR-Tools ${data.ortoolsVersion} CP-SAT。先最小化工资，再最小化与个人目标班次的绝对偏差总和。替班时先最小化增减人次。每一步证实最优后才锁定该值，并由独立程序验证排班。`
              : `OR-Tools ${data.ortoolsVersion} CP-SAT ran offline. It minimises wages, then the sum of absolute differences from individual shift targets. Repairs minimise assignment changes first. Each value is locked only once proven optimal. A separate validator checks the schedules.`}
          </p>
          {cases.map(({ title, result }) => (
            <div key={title}>
              <h4>
                {title} · {result.status}
              </h4>
              <table>
                <thead>
                  <tr>
                    {(zh ? ['目标', '值', '下界', '时间上限'] : ['Objective', 'Value', 'Bound', 'Limit']).map(
                      (h) => (
                        <th key={h}>{h}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {result.stages.map((row) => (
                    <tr key={row.name}>
                      <td>{objective[row.name]}</td>
                      <td>{row.value ?? '—'}</td>
                      <td>{row.bound ?? '—'}</td>
                      <td>{row.limit} s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          <p>
            {zh
              ? 'OPTIMAL 表示已证最优。FEASIBLE 表示有解但未证最优。INFEASIBLE 表示已证无解。UNKNOWN 表示结果未定，超时不能证明无解。'
              : 'OPTIMAL proves a best solution. FEASIBLE finds a solution without that proof. INFEASIBLE proves none exists. UNKNOWN is inconclusive. A timeout alone cannot prove infeasibility.'}
          </p>
        </section>
      </div>
    </details>
  )
}
