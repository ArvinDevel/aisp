"""
Knowledge Retriever Agent - 知识检索Agent

负责评估病史采集覆盖率、临床相关性和SOAP流程推进。
"""

from typing import Dict, Any, List, Tuple
from app.models.schemas import AgentOutput, SessionState, VariantData, SOAPStage
from app.core.logging import logger


class KnowledgeRetrieverAgent:
    """知识检索Agent"""

    def __init__(self):
        self.name = "knowledge_retriever"

        # 病史采集要素权重
        self.history_weights = {
            "chief_complaint": 0.15,  # 主诉
            "onset_time": 0.10,       # 起病时间
            "symptom_character": 0.10, # 症状特点
            "symptom_location": 0.08,  # 症状部位
            "symptom_radiation": 0.05, # 症状放射
            "symptom_intensity": 0.08, # 症状强度
            "aggravating_factors": 0.08, # 加重因素
            "relieving_factors": 0.08,   # 缓解因素
            "associated_symptoms": 0.10, # 伴随症状
            "past_history": 0.08,        # 既往史
            "family_history": 0.05,      # 家族史
            "personal_history": 0.05     # 个人史
        }

    async def evaluate(self,
                       user_input: str,
                       session_state: SessionState,
                       variant_data: VariantData) -> AgentOutput:
        """
        评估用户输入的知识维度

        Args:
            user_input: 用户输入
            session_state: 当前会话状态
            variant_data: 病例变体数据

        Returns:
            AgentOutput: 评估结果
        """

        try:
            # 计算病史采集覆盖率
            coverage_score = self._calculate_coverage(user_input, session_state, variant_data)

            # 评估临床相关性
            relevance_score = self._evaluate_clinical_relevance(user_input, variant_data)

            # 检查SOAP阶段转换
            stage_transition = self._check_stage_transition(user_input, session_state)

            # 更新会话状态
            updated_state = self._update_session_state(session_state, coverage_score, stage_transition)

            output = {
                "coverage": coverage_score,
                "clinical_relevance": relevance_score,
                "stage_transition": stage_transition,
                "updated_state": updated_state.dict(),
                "evaluation_score": self._calculate_evaluation_score(
                    coverage_score, relevance_score
                ),
                "feedback": self._generate_feedback(
                    coverage_score, relevance_score, stage_transition
                )
            }

            logger.info(f"KnowledgeRetriever evaluation completed: {output}")

            return AgentOutput(
                agent_name=self.name,
                output=output
            )

        except Exception as e:
            logger.error(f"KnowledgeRetriever evaluation error: {e}")
            return AgentOutput(
                agent_name=self.name,
                output={
                    "coverage": session_state.coverage,
                    "clinical_relevance": 0.7,
                    "stage_transition": None,
                    "updated_state": session_state.dict(),
                    "evaluation_score": 0.7,
                    "feedback": "评估过程中出现错误",
                    "error": str(e)
                }
            )

    def _calculate_coverage(self,
                           user_input: str,
                           session_state: SessionState,
                           variant_data: VariantData) -> float:
        """计算病史采集覆盖率"""

        current_coverage = session_state.coverage

        # 检查用户输入中包含的病史要素
        history_elements = variant_data.history_elements
        covered_elements = set()

        for element in history_elements:
            element_id = element.get("element_id", "")
            trigger_keywords = element.get("trigger_keywords", [])

            # 检查是否触发了该要素
            if any(keyword in user_input for keyword in trigger_keywords):
                covered_elements.add(element_id)

        # 计算新增覆盖率
        total_weight = sum(self.history_weights.values())
        covered_weight = sum(self.history_weights.get(elem, 0) for elem in covered_elements)

        new_coverage = min(1.0, current_coverage + (covered_weight / total_weight * 0.3))

        return new_coverage

    def _evaluate_clinical_relevance(self, user_input: str, variant_data: VariantData) -> float:
        """评估临床相关性"""

        medical_info = variant_data.medical_info
        chief_complaint = medical_info.get("chief_complaint", "").lower()

        relevance_score = 0.5  # 基础分数

        # 检查是否与主诉相关
        complaint_keywords = chief_complaint.split()
        input_words = user_input.lower().split()

        matching_words = set(complaint_keywords) & set(input_words)
        if matching_words:
            relevance_score += 0.3

        # 检查是否询问关键症状
        key_symptoms = medical_info.get("key_symptoms", [])
        symptom_keywords = []
        for symptom in key_symptoms:
            if isinstance(symptom, dict) and "name" in symptom:
                symptom_keywords.extend(symptom["name"].split())

        symptom_matches = set(symptom_keywords) & set(input_words)
        if symptom_matches:
            relevance_score += 0.2

        return min(1.0, relevance_score)

    def _check_stage_transition(self, user_input: str, session_state: SessionState) -> Dict[str, Any]:
        """检查SOAP阶段转换"""

        current_stage = session_state.soap_stage

        # 定义阶段转换触发条件（基于飞书PRD）
        transition_triggers = {
            "S_to_O": [
                "我想检查一下", "请躺下我来检查一下你的腹部",
                "让我听听您的心脏", "需要做一些检查"
            ],
            "O_to_A": [
                "根据您的病史和检查结果，我认为您的情况是",
                "我初步考虑几个可能性", "诊断考虑", "可能的原因是"
            ],
            "A_to_P": [
                "我建议我们从以下几个方面开始治疗",
                "接下来我给您制定一个治疗计划", "治疗方案", "处置计划"
            ]
        }

        # 检查是否触发阶段转换
        for transition, triggers in transition_triggers.items():
            if any(trigger in user_input for trigger in triggers):
                if transition == "S_to_O" and current_stage == "S":
                    return {
                        "transition": True,
                        "from_stage": "S",
                        "to_stage": "O",
                        "reason": "学生主动提出检查"
                    }
                elif transition == "O_to_A" and current_stage == "O":
                    return {
                        "transition": True,
                        "from_stage": "O",
                        "to_stage": "A",
                        "reason": "学生开始诊断分析"
                    }
                elif transition == "A_to_P" and current_stage == "A":
                    return {
                        "transition": True,
                        "from_stage": "A",
                        "to_stage": "P",
                        "reason": "学生开始制定治疗计划"
                    }

        return {
            "transition": False,
            "current_stage": current_stage,
            "reason": "未达到阶段转换条件"
        }

    def _update_session_state(self,
                             session_state: SessionState,
                             coverage_score: float,
                             stage_transition: Dict[str, Any]) -> SessionState:
        """更新会话状态"""

        updated_state = session_state.copy()

        # 更新覆盖率
        updated_state.coverage = coverage_score

        # 更新回合数
        updated_state.turn_count += 1

        # 检查阶段转换
        if stage_transition.get("transition"):
            new_stage = stage_transition["to_stage"]
            if new_stage not in updated_state.completed_stages:
                updated_state.completed_stages.append(new_stage)
            updated_state.soap_stage = SOAPStage(new_stage)

        # 更新时间戳
        import datetime
        updated_state.last_update = datetime.datetime.now().isoformat()

        return updated_state

    def _calculate_evaluation_score(self, coverage: float, relevance: float) -> float:
        """计算评估总分"""
        # 覆盖率权重70%，相关性权重30%
        return coverage * 0.7 + relevance * 0.3

    def _generate_feedback(self,
                          coverage: float,
                          relevance: float,
                          stage_transition: Dict[str, Any]) -> str:
        """生成反馈信息"""

        feedback_parts = []

        # 覆盖率反馈
        if coverage >= 0.9:
            feedback_parts.append("病史采集非常完整")
        elif coverage >= 0.7:
            feedback_parts.append("病史采集较为完整")
        elif coverage >= 0.5:
            feedback_parts.append("病史采集基本完整，建议继续询问")
        else:
            feedback_parts.append("病史采集不够完整，需要更多信息")

        # 相关性反馈
        if relevance >= 0.8:
            feedback_parts.append("问题与病情高度相关")
        elif relevance >= 0.6:
            feedback_parts.append("问题与病情相关")
        else:
            feedback_parts.append("建议询问更多与主诉相关的信息")

        # 阶段转换反馈
        if stage_transition.get("transition"):
            feedback_parts.append(f"进入{stage_transition['to_stage']}阶段")

        return "；".join(feedback_parts)
