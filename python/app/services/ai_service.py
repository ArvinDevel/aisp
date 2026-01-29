"""
AI Service - 封装AI编排逻辑
"""

from typing import Dict, Any
from app.models.schemas import OrchestrationRequest, OrchestrationResponse
from app.agents.director import DirectorAgent
from app.core.llm_client import llm_client
from app.core.logging import logger


class AIService:
    """AI服务类"""

    def __init__(self):
        self.director = DirectorAgent()

    async def orchestrate(self, request: OrchestrationRequest) -> OrchestrationResponse:
        """
        执行Multi-Agent编排

        Args:
            request: 编排请求

        Returns:
            OrchestrationResponse: 编排响应
        """
        try:
            logger.info("Starting AI orchestration")

            # 调用Director进行编排
            response = await self.director.orchestrate(request)

            logger.info("AI orchestration completed successfully")
            return response

        except Exception as e:
            logger.error(f"AI orchestration failed: {e}")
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

    async def evaluate_exam_request(self, exam_types: list, session_data: Dict[str, Any]) -> Dict[str, Any]:
        """评估辅助检查申请 - 使用真实LLM"""
        try:
            # 准备评估数据
            exam_data = {
                "exam_types": exam_types,
                "reasoning": session_data.get("reasoning", ""),
                "session_context": session_data
            }

            # 获取医疗上下文
            medical_context = session_data.get("medical_context", {})

            # 调用LLM评估
            evaluation = await llm_client.evaluate_medical_action(
                action_type="exam",
                action_data=exam_data,
                medical_context=medical_context
            )

            logger.info(f"Exam evaluation completed: {evaluation}")
            return evaluation

        except Exception as e:
            logger.error(f"Exam evaluation failed: {e}")
            return {
                "rationale_score": 85,
                "feedback": "检查评估失败，使用默认分数"
            }

    async def evaluate_diagnosis(self, diagnosis_data: Dict[str, Any]) -> Dict[str, Any]:
        """评估诊断结果 - 使用真实LLM"""
        try:
            # 获取医疗上下文
            medical_context = diagnosis_data.get("medical_context", {})

            # 调用LLM评估
            evaluation = await llm_client.evaluate_medical_action(
                action_type="diagnosis",
                action_data=diagnosis_data,
                medical_context=medical_context
            )

            logger.info(f"Diagnosis evaluation completed: {evaluation}")
            return evaluation

        except Exception as e:
            logger.error(f"Diagnosis evaluation failed: {e}")
            return {
                "primary_accuracy": 80,
                "differential_completeness": 75,
                "reasoning_logic": 78,
                "weighted_score": 78,
                "feedback": "诊断评估失败，使用默认分数"
            }

    async def evaluate_plan(self, plan_data: Dict[str, Any]) -> Dict[str, Any]:
        """评估处置计划 - 使用真实LLM"""
        try:
            # 获取医疗上下文
            medical_context = plan_data.get("medical_context", {})

            # 调用LLM评估
            evaluation = await llm_client.evaluate_medical_action(
                action_type="plan",
                action_data=plan_data,
                medical_context=medical_context
            )

            logger.info(f"Plan evaluation completed: {evaluation}")
            return evaluation

        except Exception as e:
            logger.error(f"Plan evaluation failed: {e}")
            return {
                "medication_rationality": 85,
                "education_completeness": 88,
                "followup_reasonableness": 82,
                "weighted_score": 85,
                "feedback": "处置计划评估失败，使用默认分数"
            }


# 全局AI服务实例
ai_service = AIService()
