"""
Director Agent - 剧情导演Agent

负责协调生理中控、心理状态、知识检索三个Agent，并生成最终响应。
"""

import asyncio
from typing import Dict, Any
from app.models.schemas import (
    OrchestrationRequest, OrchestrationResponse,
    AgentOutput, SOAPStage, DimensionType
)
from app.agents.physio_guard import PhysioGuardAgent
from app.agents.psycho_guard import PsychoGuardAgent
from app.agents.knowledge_retriever import KnowledgeRetrieverAgent
from app.core.llm_client import llm_client
from app.core.logging import logger


class DirectorAgent:
    """剧情导演Agent"""

    def __init__(self):
        self.name = "director"
        self.physio_agent = PhysioGuardAgent()
        self.psycho_agent = PsychoGuardAgent()
        self.knowledge_agent = KnowledgeRetrieverAgent()

    async def orchestrate(self, request: OrchestrationRequest) -> OrchestrationResponse:
        """
        协调三个子Agent并生成最终响应

        Args:
            request: 编排请求

        Returns:
            OrchestrationResponse: 编排响应
        """

        try:
            logger.info(f"Director starting orchestration for session")

            # 并行调用三个Agent
            agent_tasks = [
                self.physio_agent.validate(
                    request.user_input,
                    request.session_state,
                    request.variant_data
                ),
                self.psycho_agent.analyze_emotion(
                    request.user_input,
                    request.session_state,
                    request.variant_data
                ),
                self.knowledge_agent.evaluate(
                    request.user_input,
                    request.session_state,
                    request.variant_data
                )
            ]

            # 等待所有Agent完成
            agent_results = await asyncio.gather(*agent_tasks)

            # 解析Agent结果
            physio_result = self._get_agent_result(agent_results, "physio_guard")
            psycho_result = self._get_agent_result(agent_results, "psycho_guard")
            knowledge_result = self._get_agent_result(agent_results, "knowledge_retriever")

            # 生成AI响应
            ai_response = await self._generate_ai_response(
                request, physio_result, psycho_result, knowledge_result
            )

            # 更新评分
            updated_scores = self._calculate_updated_scores(
                knowledge_result, psycho_result, physio_result
            )

            # 检查是否应该结束对话
            should_end = self._check_ending_conditions(
                knowledge_result.get("updated_state", {}),
                knowledge_result.get("coverage", 0)
            )

            # 生成反馈信息
            feedback = self._generate_feedback(
                physio_result, psycho_result, knowledge_result
            )

            response = OrchestrationResponse(
                response=ai_response,
                updated_scores=updated_scores,
                soap_stage=knowledge_result.get("updated_state", {}).get("soap_stage", request.session_state.soap_stage),
                should_end=should_end,
                feedback=feedback
            )

            logger.info(f"Director orchestration completed: should_end={should_end}")
            return response

        except Exception as e:
            logger.error(f"Director orchestration error: {e}")
            # 返回安全的默认响应
            return OrchestrationResponse(
                response="我需要您提供更多信息来帮助您。",
                updated_scores={
                    "history_completeness": 0,
                    "clinical_relevance": 0,
                    "clinical_reasoning": 0,
                    "communication": 0,
                    "risk_awareness": 0,
                    "followup_plan": 0,
                },
                soap_stage=request.session_state.soap_stage,
                should_end=False,
                feedback="AI处理过程中出现错误，请继续对话"
            )

    def _get_agent_result(self, results: list[AgentOutput], agent_name: str) -> Dict[str, Any]:
        """获取指定Agent的结果"""
        for result in results:
            if result.agent_name == agent_name:
                return result.output
        return {}

    async def _generate_ai_response(self,
                                   request: OrchestrationRequest,
                                   physio_result: Dict[str, Any],
                                   psycho_result: Dict[str, Any],
                                   knowledge_result: Dict[str, Any]) -> str:
        """
        基于三个Agent的结果生成AI响应

        使用真实的LLM调用生成自然语言响应
        """

        try:
            # 获取患者信息
            patient_info = request.variant_data.patient_info
            personality = request.variant_data.personality
            medical_info = request.variant_data.medical_info

            # 获取当前SOAP阶段
            soap_stage = knowledge_result.get("updated_state", {}).get("soap_stage", request.session_state.soap_stage)

            # 生成患者响应
            response = await llm_client.generate_patient_response(
                user_input=request.user_input,
                patient_profile={
                    **patient_info,
                    "personality": personality,
                    "chief_complaint": medical_info.get("chief_complaint", "")
                },
                session_context={
                    "turn_count": request.session_state.turn_count,
                    "soap_stage": soap_stage,
                    "coverage": knowledge_result.get("coverage", 0)
                },
                soap_stage=soap_stage.value
            )

            return response

        except Exception as e:
            logger.error(f"Error generating AI response: {e}")
            # 返回简单的默认响应
            return "好的，我明白了。请继续。"

    def _calculate_updated_scores(self,
                                 knowledge_result: Dict[str, Any],
                                 psycho_result: Dict[str, Any],
                                 physio_result: Dict[str, Any]) -> Dict[DimensionType, int]:
        """计算更新的评分"""

        scores = {}

        # 病史采集完整性 (知识检索Agent)
        coverage = knowledge_result.get("coverage", 0)
        scores[DimensionType.history_completeness] = int(coverage * 100)

        # 临床相关性 (知识检索Agent)
        relevance = knowledge_result.get("clinical_relevance", 0)
        scores[DimensionType.clinical_relevance] = int(relevance * 100)

        # 临床逻辑与思维结构 (暂时设为0，等待诊断/计划提交)
        scores[DimensionType.clinical_reasoning] = 0

        # 医患沟通能力 (心理状态Agent)
        respect_score = psycho_result.get("respect_score", 0)
        scores[DimensionType.communication] = int(respect_score * 100)

        # 风险识别与安全意识 (生理中控Agent)
        safety_risks = physio_result.get("safety_risks", [])
        risk_score = max(0, 100 - len(safety_risks) * 20)  # 每发现一个风险减20分
        scores[DimensionType.risk_awareness] = risk_score

        # 随访与处置计划 (暂时设为0，等待计划提交)
        scores[DimensionType.followup_plan] = 0

        return scores

    def _check_ending_conditions(self, updated_state: Dict[str, Any], coverage: float) -> bool:
        """
        检查是否应该结束对话

        基于飞书PRD的结束条件
        """

        # 条件1：病史采集完整性≥90%
        if coverage >= 0.90:
            return True

        # 条件2：所有SOAP阶段都已完成
        completed_stages = updated_state.get("completed_stages", [])
        soap_stages = ["S", "O", "A", "P"]
        if all(stage in completed_stages for stage in soap_stages):
            return True

        # 条件3：学生主动提出结束（通过消息类型判断）
        # 暂时不处理，等待前端传递

        # 条件4：达到30回合上限
        turn_count = updated_state.get("turn_count", 0)
        if turn_count >= 30:
            return True

        # 条件5：达到15分钟上限（简化检查）
        # 实际应检查时间戳

        return False

    def _generate_feedback(self,
                          physio_result: Dict[str, Any],
                          psycho_result: Dict[str, Any],
                          knowledge_result: Dict[str, Any]) -> str:
        """生成综合反馈信息"""

        feedback_parts = []

        # 生理中控反馈
        safety_risks = physio_result.get("safety_risks", [])
        if safety_risks:
            feedback_parts.append(f"⚠️ {safety_risks[0]}")

        # 心理状态反馈
        communication_feedback = psycho_result.get("communication_feedback", "")
        if communication_feedback:
            feedback_parts.append(communication_feedback)

        # 知识检索反馈
        knowledge_feedback = knowledge_result.get("feedback", "")
        if knowledge_feedback:
            feedback_parts.append(knowledge_feedback)

        return " | ".join(feedback_parts) if feedback_parts else "继续保持良好沟通"
