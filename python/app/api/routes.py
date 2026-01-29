"""
API Routes for AI Service
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Dict, Any
from app.models.schemas import OrchestrationRequest, OrchestrationResponse
from app.services.ai_service import ai_service
from app.core.logging import logger

router = APIRouter()


class OrchestrationRequestModel(BaseModel):
    """编排请求模型"""
    user_input: str
    message_type: str = "question"
    session_state: Dict[str, Any]
    variant_data: Dict[str, Any]
    metadata: Dict[str, Any] = {}


@router.post("/orchestrate", response_model=OrchestrationResponse)
async def orchestrate(request: OrchestrationRequestModel):
    """
    执行Multi-Agent编排

    - **user_input**: 用户输入文本
    - **message_type**: 消息类型 (question, exam_request, diagnosis, plan, empathy, closure)
    - **session_state**: 会话状态
    - **variant_data**: 病例变体数据
    - **metadata**: 附加元数据
    """
    try:
        logger.info(f"Received orchestration request")

        # 转换为内部模型
        orchestration_request = OrchestrationRequest(
            user_input=request.user_input,
            message_type=request.message_type,
            session_state=request.session_state,
            variant_data=request.variant_data,
            metadata=request.metadata
        )

        # 执行编排
        response = await ai_service.orchestrate(orchestration_request)

        logger.info("Orchestration completed successfully")
        return response

    except Exception as e:
        logger.error(f"Orchestration failed: {e}")
        raise HTTPException(status_code=500, detail=f"AI编排失败: {str(e)}")


@router.post("/evaluate-exam")
async def evaluate_exam(exam_data: Dict[str, Any]):
    """评估辅助检查申请"""
    try:
        result = await ai_service.evaluate_exam_request(
            exam_data.get("exam_types", []),
            exam_data
        )
        return result
    except Exception as e:
        logger.error(f"Exam evaluation failed: {e}")
        raise HTTPException(status_code=500, detail=f"检查评估失败: {str(e)}")


@router.post("/evaluate-diagnosis")
async def evaluate_diagnosis(diagnosis_data: Dict[str, Any]):
    """评估诊断结果"""
    try:
        result = await ai_service.evaluate_diagnosis(diagnosis_data)
        return result
    except Exception as e:
        logger.error(f"Diagnosis evaluation failed: {e}")
        raise HTTPException(status_code=500, detail=f"诊断评估失败: {str(e)}")


@router.post("/evaluate-plan")
async def evaluate_plan(plan_data: Dict[str, Any]):
    """评估处置计划"""
    try:
        result = await ai_service.evaluate_plan(plan_data)
        return result
    except Exception as e:
        logger.error(f"Plan evaluation failed: {e}")
        raise HTTPException(status_code=500, detail=f"处置计划评估失败: {str(e)}")


@router.get("/health")
async def health_check():
    """健康检查"""
    return {
        "status": "healthy",
        "service": "AISP AI Service",
        "version": "1.0.0"
    }
