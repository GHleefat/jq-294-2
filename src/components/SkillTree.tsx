import { useGameStore } from "../store/gameStore";
import { SKILL_DEFS, SKILL_BRANCHES, SkillId } from "../utils/petData";
import { getSkillUpgradeCost } from "../utils/gameLogic";
import { Sparkles, X } from "lucide-react";
import { useState } from "react";

export default function SkillTree() {
  const skillPoints = useGameStore((s) => s.skillPoints);
  const skills = useGameStore((s) => s.skills);
  const upgradeSkill = useGameStore((s) => s.upgradeSkill);
  const [isOpen, setIsOpen] = useState(false);

  const canUpgrade = (skillId: SkillId) => {
    const level = skills[skillId].current;
    const cost = getSkillUpgradeCost(skillId, level);
    return cost !== null && skillPoints >= cost;
  };

  const handleUpgrade = (skillId: SkillId) => {
    if (canUpgrade(skillId)) {
      upgradeSkill(skillId);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-100 hover:bg-purple-200 rounded-full transition-colors text-purple-800 font-medium"
      >
        <Sparkles className="w-4 h-4" />
        <span className="text-sm">技能</span>
        <span className="bg-purple-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold tabular-nums">
          {skillPoints}
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border-2 border-purple-200 max-w-lg w-full mx-4 animate-bounce-in">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-purple-500" />
                <h3 className="text-lg font-bold text-purple-800">美容师技能树</h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 bg-purple-100 px-3 py-1 rounded-full">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-bold text-purple-700 tabular-nums">{skillPoints} 点</span>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-purple-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-purple-400" />
                </button>
              </div>
            </div>

            <div className="space-y-5">
              {SKILL_BRANCHES.map((branch) => {
                const branchSkills = SKILL_DEFS.filter((s) => s.branch === branch.id);
                const branchColorMap: Record<string, { bg: string; border: string; text: string; badge: string; dot: string }> = {
                  efficiency: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-800", badge: "bg-blue-500", dot: "bg-blue-400" },
                  handling: { bg: "bg-purple-50", border: "border-purple-200", text: "text-purple-800", badge: "bg-purple-500", dot: "bg-purple-400" },
                  charm: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-800", badge: "bg-amber-500", dot: "bg-amber-400" },
                };
                const colors = branchColorMap[branch.id];

                return (
                  <div key={branch.id}>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-lg">{branch.emoji}</span>
                      <span className={`text-sm font-bold ${colors.text}`}>{branch.name}</span>
                    </div>
                    <div className="space-y-2">
                      {branchSkills.map((def) => {
                        const level = skills[def.id].current;
                        const cost = getSkillUpgradeCost(def.id, level);
                        const upgradable = canUpgrade(def.id);
                        const isMaxed = level >= def.maxLevel;
                        const currentEffect = level > 0 ? def.effectPerLevel[level - 1] : 0;
                        const nextEffect = !isMaxed ? def.effectPerLevel[level] : null;

                        return (
                          <div
                            key={def.id}
                            className={`
                              flex items-center gap-3 p-3 rounded-xl border-2 transition-all
                              ${isMaxed
                                ? `${colors.bg} ${colors.border}`
                                : upgradable
                                  ? `bg-white ${colors.border} hover:shadow-md`
                                  : "bg-gray-50 border-gray-200 opacity-80"
                              }
                            `}
                          >
                            <div className={`text-2xl flex-shrink-0 ${upgradable && !isMaxed ? "animate-pulse" : ""}`}>
                              {def.emoji}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className={`text-sm font-bold ${colors.text}`}>{def.name}</span>
                                <div className="flex items-center gap-0.5">
                                  {Array.from({ length: def.maxLevel }).map((_, i) => (
                                    <div
                                      key={i}
                                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                                        i < level ? colors.dot : "bg-gray-200"
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              <div className="text-xs text-gray-500">{def.description}</div>
                              {level > 0 && (
                                <div className="text-xs text-gray-400 mt-0.5">
                                  当前: {def.effectLabel.replace("{v}", String(Math.round(currentEffect * 100)))}
                                </div>
                              )}
                              {!isMaxed && nextEffect !== null && (
                                <div className="text-xs text-emerald-500 mt-0.5">
                                  下级: {def.effectLabel.replace("{v}", String(Math.round(nextEffect * 100)))}
                                </div>
                              )}
                            </div>
                            <div className="flex-shrink-0">
                              {isMaxed ? (
                                <span className={`text-xs font-bold ${colors.text} flex items-center gap-1`}>
                                  ✅ 满级
                                </span>
                              ) : (
                                <button
                                  onClick={() => handleUpgrade(def.id)}
                                  disabled={!upgradable}
                                  className={`
                                    px-3 py-1.5 rounded-lg text-xs font-bold transition-all
                                    ${upgradable
                                      ? `${colors.badge} text-white hover:scale-105 shadow-sm`
                                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                                    }
                                  `}
                                >
                                  💎 {cost}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 text-center">
              <span className="text-xs text-gray-400">每服务一只宠物获得1技能点 💎</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
