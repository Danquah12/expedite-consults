"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Calculator, Flame, Scale, Sparkles } from "lucide-react";

type Gender = "male" | "female";
type GoalType = "fat-loss" | "recomp" | "lean-bulk";

const ACTIVITY_LEVELS = [
  { id: "sedentary", label: "Sedentary (Desk job, <4k steps)", factor: 1.2 },
  { id: "light", label: "Lightly Active (1-2 workouts/wk)", factor: 1.375 },
  { id: "moderate", label: "Moderately Active (3-4 workouts/wk)", factor: 1.55 },
  { id: "very", label: "Very Active (5-6 intense sessions/wk)", factor: 1.725 },
  { id: "athlete", label: "Athlete / Twice Daily Training", factor: 1.9 },
] as const;

const GOAL_OPTIONS: {
  id: GoalType;
  label: string;
  deltaLabel: string;
  calorieMultiplier: number;
  proteinPerKg: number;
  fatShare: number;
}[] = [
  {
    id: "fat-loss",
    label: "Fat Loss",
    deltaLabel: "-20% Deficit",
    calorieMultiplier: 0.8,
    proteinPerKg: 2.1,
    fatShare: 0.25,
  },
  {
    id: "recomp",
    label: "Body Recomp",
    deltaLabel: "Maintenance",
    calorieMultiplier: 1.0,
    proteinPerKg: 2.0,
    fatShare: 0.27,
  },
  {
    id: "lean-bulk",
    label: "Lean Bulk",
    deltaLabel: "+12% Surplus",
    calorieMultiplier: 1.12,
    proteinPerKg: 1.9,
    fatShare: 0.25,
  },
];

interface MacroCalculatorProps {
  onApplyGoal?: (goalSummary: string) => void;
}

export default function MacroCalculator({ onApplyGoal }: MacroCalculatorProps) {
  const [age, setAge] = useState<number>(28);
  const [gender, setGender] = useState<Gender>("male");
  const [heightCm, setHeightCm] = useState<number>(175);
  const [weightKg, setWeightKg] = useState<number>(76);
  const [activityFactor, setActivityFactor] = useState<number>(1.55);
  const [goal, setGoal] = useState<GoalType>("fat-loss");

  const stats = useMemo(() => {
    const safeAge = Math.max(14, Math.min(80, Number.isFinite(age) ? age : 28));
    const safeHeight = Math.max(120, Math.min(230, Number.isFinite(heightCm) ? heightCm : 175));
    const safeWeight = Math.max(35, Math.min(200, Number.isFinite(weightKg) ? weightKg : 76));

    const heightM = safeHeight / 100;
    const bmi = safeWeight / (heightM * heightM);

    let bmiCategory = "Normal Weight";
    if (bmi < 18.5) bmiCategory = "Underweight";
    else if (bmi >= 25 && bmi < 30) bmiCategory = "Overweight";
    else if (bmi >= 30) bmiCategory = "Obese";

    // Mifflin-St Jeor equation
    const bmr =
      10 * safeWeight +
      6.25 * safeHeight -
      5 * safeAge +
      (gender === "male" ? 5 : -161);

    const tdee = bmr * activityFactor;
    const goalCfg =
      GOAL_OPTIONS.find((g) => g.id === goal) ?? GOAL_OPTIONS[0];

    const targetCalories = Math.round(tdee * goalCfg.calorieMultiplier);
    const proteinGrams = Math.round(safeWeight * goalCfg.proteinPerKg);
    const fatGrams = Math.round((targetCalories * goalCfg.fatShare) / 9);
    const remainingCalories = Math.max(
      200,
      targetCalories - proteinGrams * 4 - fatGrams * 9
    );
    const carbGrams = Math.round(remainingCalories / 4);

    const totalMacroKcal = proteinGrams * 4 + carbGrams * 4 + fatGrams * 9;
    const proteinPct = Math.round(((proteinGrams * 4) / totalMacroKcal) * 100);
    const carbPct = Math.round(((carbGrams * 4) / totalMacroKcal) * 100);
    const fatPct = Math.max(1, 100 - proteinPct - carbPct);

    return {
      bmi: Number(bmi.toFixed(1)),
      bmiCategory,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      targetCalories,
      proteinGrams,
      carbGrams,
      fatGrams,
      proteinPct,
      carbPct,
      fatPct,
      goalLabel: goalCfg.label,
    };
  }, [age, gender, heightCm, weightKg, activityFactor, goal]);

  return (
    <section
      id="calculator"
      className="relative overflow-hidden bg-[#07070A] py-20 text-white sm:py-24"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(circle at 80% 20%, rgba(220,38,38,0.18), transparent 45%)",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-red-400">
              <Calculator className="h-3.5 w-3.5" />
              Science-Based Blueprint
            </span>
            <h2 className="mt-4 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-5xl">
              Interactive <span className="text-[#EF4444]">Macro & TDEE</span>{" "}
              Calculator
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-zinc-400">
            Powered by the Mifflin-St Jeor equation. Dial in your exact daily
            calorie target and protein-carb-fat split before we build your
            customized meal plan.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Inputs Panel */}
          <div className="rounded-2xl border border-white/10 bg-[#101016] p-6 shadow-2xl sm:p-8 lg:col-span-7">
            <div className="grid gap-5 sm:grid-cols-2">
              {/* Gender */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Biological Sex
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {(["male", "female"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setGender(item)}
                      className={`rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition ${
                        gender === item
                          ? "border-red-500 bg-red-600/20 text-white"
                          : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Age */}
              <div>
                <label
                  htmlFor="calc-age"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Age (Years)
                </label>
                <input
                  id="calc-age"
                  type="number"
                  min={14}
                  max={80}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm font-medium text-white outline-none transition focus:border-red-500"
                />
              </div>

              {/* Height */}
              <div>
                <label
                  htmlFor="calc-height"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Height (cm)
                </label>
                <input
                  id="calc-height"
                  type="number"
                  min={120}
                  max={230}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm font-medium text-white outline-none transition focus:border-red-500"
                />
              </div>

              {/* Weight */}
              <div>
                <label
                  htmlFor="calc-weight"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Weight (kg)
                </label>
                <input
                  id="calc-weight"
                  type="number"
                  min={35}
                  max={200}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm font-medium text-white outline-none transition focus:border-red-500"
                />
              </div>

              {/* Activity Level */}
              <div>
                <label
                  htmlFor="calc-activity"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Activity Level
                </label>
                <select
                  id="calc-activity"
                  value={activityFactor}
                  onChange={(e) => setActivityFactor(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#07070A] px-3.5 py-2.5 text-sm font-medium text-white outline-none transition focus:border-red-500"
                >
                  {ACTIVITY_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.factor}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Goal */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Transformation Goal
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {GOAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGoal(opt.id)}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                        goal === opt.id
                          ? "border-red-500 bg-red-600/20 text-white"
                          : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      <span className="text-sm font-bold">{opt.label}</span>
                      <span className="mt-0.5 text-xs text-red-400">
                        {opt.deltaLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live Results Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-red-500/30 bg-gradient-to-br from-[#170B0E] via-[#101016] to-[#0B0B10] p-6 shadow-2xl sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-red-400">
                  Daily Target Calories
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-xs font-medium text-zinc-300">
                  <Scale className="h-3.5 w-3.5 text-red-400" />
                  BMI {stats.bmi} ({stats.bmiCategory})
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-5xl font-bold tracking-tight text-white">
                  {stats.targetCalories.toLocaleString("en-US")}
                </span>
                <span className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  kcal / day
                </span>
              </div>

              {/* BMR & TDEE Badges */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-black/40 p-3.5">
                  <div className="text-xs text-zinc-400">Basal Metabolic Rate</div>
                  <div className="mt-1 flex items-center gap-1.5 text-lg font-bold text-white">
                    <Flame className="h-4 w-4 text-red-500" />
                    {stats.bmr.toLocaleString("en-US")} kcal
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-3.5">
                  <div className="text-xs text-zinc-400">Maintenance (TDEE)</div>
                  <div className="mt-1 flex items-center gap-1.5 text-lg font-bold text-white">
                    <Sparkles className="h-4 w-4 text-red-500" />
                    {stats.tdee.toLocaleString("en-US")} kcal
                  </div>
                </div>
              </div>

              {/* Macro Breakdown */}
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <span>Daily Macro Split</span>
                  <span>{stats.goalLabel}</span>
                </div>

                {/* Progress Bar */}
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ width: `${stats.proteinPct}%` }}
                    className="bg-red-500 transition-all duration-300"
                    title={`Protein ${stats.proteinPct}%`}
                  />
                  <div
                    style={{ width: `${stats.carbPct}%` }}
                    className="bg-amber-400 transition-all duration-300"
                    title={`Carbs ${stats.carbPct}%`}
                  />
                  <div
                    style={{ width: `${stats.fatPct}%` }}
                    className="bg-sky-400 transition-all duration-300"
                    title={`Fats ${stats.fatPct}%`}
                  />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                    <div className="text-xs font-medium text-red-400">
                      Protein ({stats.proteinPct}%)
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-white">
                      {stats.proteinGrams}g
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                    <div className="text-xs font-medium text-amber-300">
                      Carbs ({stats.carbPct}%)
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-white">
                      {stats.carbGrams}g
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                    <div className="text-xs font-medium text-sky-300">
                      Fats ({stats.fatPct}%)
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-white">
                      {stats.fatGrams}g
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onApplyGoal?.(
                  `${stats.goalLabel} (${stats.targetCalories} kcal, ${stats.proteinGrams}g protein)`
                )
              }
              className="crimson-cta-glow mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#EF4444]"
            >
              Get a Custom Meal Plan for These Macros
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
