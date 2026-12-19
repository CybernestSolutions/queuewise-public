import { flipPlan } from './flip';

describe('flipPlan', () => {
  const m = (o: Record<string, number>) => new Map(Object.entries(o));

  it('plans nothing on the first render', () => {
    expect(flipPlan(m({}), m({ A: 0, B: 96 }))).toEqual({ moved: [], entered: [] });
  });

  it('leaves unchanged rows alone', () => {
    expect(flipPlan(m({ A: 0, B: 96 }), m({ A: 0, B: 96 }))).toEqual({ moved: [], entered: [] });
  });

  it('slides the rows below a removed one up from where they were', () => {
    const plan = flipPlan(m({ A: 0, B: 96, C: 192 }), m({ B: 0, C: 96 }));
    expect(plan.moved).toEqual([{ key: 'B', dy: 96 }, { key: 'C', dy: 96 }]);
    expect(plan.entered).toEqual([]);
  });

  it('marks a new row as entered and pushes the others down', () => {
    const plan = flipPlan(m({ A: 0, B: 96 }), m({ N: 0, A: 96, B: 192 }));
    expect(plan.entered).toEqual(['N']);
    expect(plan.moved).toEqual([{ key: 'A', dy: -96 }, { key: 'B', dy: -96 }]);
  });
});
