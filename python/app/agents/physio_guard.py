"""
Physio Guard Agent - 生理中控Agent

负责验证医学一致性和安全检查，确保AI响应符合医学原理。
"""

from typing import Dict, Any, List
from app.models.schemas import AgentOutput, SessionState, VariantData
from app.core.logging import logger


class PhysioGuardAgent:
    """生理中控Agent"""

    def __init__(self):
        self.name = "physio_guard"
        self.safety_rules = [
            # 危险信号检查
            "急性胸痛", "呼吸困难", "严重出血", "意识障碍",
            "高烧不退", "严重脱水", "过敏反应", "药物中毒"
        ]

    async def validate(self,
                      user_input: str,
                      session_state: SessionState,
                      variant_data: VariantData) -> AgentOutput:
        """
        验证用户输入和会话状态的医学一致性

        Args:
            user_input: 用户输入
            session_state: 当前会话状态
            variant_data: 病例变体数据

        Returns:
            AgentOutput: 验证结果
        """

        try:
            # 检查危险信号
            safety_risks = self._check_safety_risks(user_input, variant_data)

            # 检查医学一致性
            medical_consistency = self._check_medical_consistency(
                user_input, session_state, variant_data
            )

            # 检查允许暴露的信息点
            allowed_facts = self._determine_allowed_facts(
                session_state, variant_data
            )

            output = {
                "safety_risks": safety_risks,
                "medical_consistency": medical_consistency,
                "allowed_facts": allowed_facts,
                "validation_score": self._calculate_validation_score(
                    safety_risks, medical_consistency
                )
            }

            logger.info(f"PhysioGuard validation completed: {output}")

            return AgentOutput(
                agent_name=self.name,
                output=output
            )

        except Exception as e:
            logger.error(f"PhysioGuard validation error: {e}")
            return AgentOutput(
                agent_name=self.name,
                output={
                    "safety_risks": [],
                    "medical_consistency": 0.5,
                    "allowed_facts": [],
                    "validation_score": 0.5,
                    "error": str(e)
                }
            )

    def _check_safety_risks(self, user_input: str, variant_data: VariantData) -> List[str]:
        """检查安全风险"""
        risks = []

        # 检查用户输入中的危险信号
        for risk in self.safety_rules:
            if risk in user_input:
                risks.append(f"检测到潜在风险: {risk}")

        # 检查病例中的风险因素
        medical_info = variant_data.medical_info
        if "risk_factors" in medical_info:
            for factor in medical_info["risk_factors"]:
                if factor in ["高血压", "糖尿病", "心血管疾病"]:
                    risks.append(f"病例风险因素: {factor}")

        return risks

    def _check_medical_consistency(self,
                                  user_input: str,
                                  session_state: SessionState,
                                  variant_data: VariantData) -> float:
        """
        检查医学一致性

        返回0-1之间的分数，1表示完全一致
        """
        # 简化版本 - 实际应调用LLM进行医学一致性检查
        score = 0.8

        # 检查是否在合理的时间范围内
        if session_state.turn_count > 50:
            score -= 0.2

        # 检查SOAP阶段的合理性
        if session_state.soap_stage == "P" and session_state.coverage < 0.5:
            score -= 0.3

        return max(0.0, min(1.0, score))

    def _determine_allowed_facts(self,
                                 session_state: SessionState,
                                 variant_data: VariantData) -> List[str]:
        """确定当前阶段允许暴露的信息点"""

        allowed_facts = []

        # 基础信息总是允许
        allowed_facts.extend([
            "patient_name",
            "patient_age",
            "patient_gender"
        ])

        # 根据SOAP阶段开放更多信息
        if session_state.soap_stage in ["O", "A", "P"]:
            allowed_facts.extend([
                "chief_complaint",
                "history_present_illness"
            ])

        if session_state.soap_stage in ["A", "P"]:
            allowed_facts.extend([
                "physical_findings",
                "laboratory_results"
            ])

        if session_state.soap_stage == "P":
            allowed_facts.extend([
                "diagnosis",
                "treatment_plan"
            ])

        # 检查病例数据中的关键症状
        medical_info = variant_data.medical_info
        if "key_symptoms" in medical_info:
            for symptom in medical_info["key_symptoms"]:
                if isinstance(symptom, dict) and "name" in symptom:
                    if symptom.get("visibility") == "explicit":
                        allowed_facts.append(symptom["name"])

        return allowed_facts

    def _calculate_validation_score(self, safety_risks: List[str], consistency: float) -> float:
        """计算验证总分"""
        base_score = consistency

        # 安全风险会降低分数
        if safety_risks:
            base_score -= 0.2 * len(safety_risks)

        return max(0.0, min(1.0, base_score))
