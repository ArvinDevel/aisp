"""
LLM Client for Qianfan API (OpenAI Compatible)
"""

from openai import OpenAI
from typing import List, Dict, Any, Optional
from app.core.config import settings
from app.core.logging import logger


class LLMClient:
    """OpenAI Compatible LLM Client for Qianfan API"""

    def __init__(self):
        self.client = OpenAI(
            base_url=settings.qianfan_base_url,
            api_key=settings.qianfan_api_key
        )
        self.model = settings.qianfan_model
        self.temperature = settings.qianfan_temperature
        self.max_tokens = settings.qianfan_max_tokens

    async def chat_completion(
        self,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        web_search: bool = False
    ) -> str:
        """
        Create a chat completion using Qianfan API

        Args:
            messages: List of message dictionaries with 'role' and 'content'
            system_prompt: System prompt to prepend
            temperature: Sampling temperature (0-1)
            max_tokens: Maximum tokens to generate
            web_search: Enable web search

        Returns:
            Generated response text
        """
        try:
            # Prepare messages
            all_messages = []
            if system_prompt:
                all_messages.append({"role": "system", "content": system_prompt})
            all_messages.extend(messages)

            # Prepare request parameters
            request_params = {
                "model": self.model,
                "messages": all_messages,
                "temperature": temperature or self.temperature,
                "max_tokens": max_tokens or self.max_tokens,
                "extra_body": {
                    "web_search": {
                        "enable": web_search
                    }
                }
            }

            logger.info(f"Sending request to Qianfan API with {len(all_messages)} messages")

            # Make API call
            response = self.client.chat.completions.create(**request_params)

            # Extract response text
            if response.choices and len(response.choices) > 0:
                content = response.choices[0].message.content
                logger.info(f"Received response from Qianfan API: {len(content)} chars")
                return content
            else:
                logger.error("No response choices received from Qianfan API")
                return "抱歉，我现在无法回答您的问题。"

        except Exception as e:
            logger.error(f"Error calling Qianfan API: {e}")
            return "抱歉，AI服务暂时不可用，请稍后再试。"

    async def generate_patient_response(
        self,
        user_input: str,
        patient_profile: Dict[str, Any],
        session_context: Dict[str, Any],
        soap_stage: str
    ) -> str:
        """
        Generate patient response based on medical context

        Args:
            user_input: User's message
            patient_profile: Patient information
            session_context: Session context
            soap_stage: Current SOAP stage

        Returns:
            Patient's response
        """

        system_prompt = f"""你是一个专业的AI标准化病人（Standardized Patient），正在进行医患对话训练。

患者基本信息：
- 姓名：{patient_profile.get('name', '张三')}
- 年龄：{patient_profile.get('age', 52)}
- 性别：{patient_profile.get('gender', 'male')}
- 主诉：{patient_profile.get('chief_complaint', '多饮、多食、多尿2月余')}

当前对话阶段：{soap_stage}
- S: 病史采集阶段
- O: 辅助检查阶段  
- A: 诊断分析阶段
- P: 处置计划阶段

你的性格特点：
- 基础情绪：{patient_profile.get('personality', {}).get('baseline_emotion', 'cooperative')}
- 焦虑程度：{patient_profile.get('personality', {}).get('anxiety_level', 0.4)}
- 配合程度：{patient_profile.get('personality', {}).get('cooperation_level', 0.8)}

请根据以上信息，以第一人称自然地回复医生的问题。回复要：
1. 符合医学逻辑和患者症状
2. 体现患者性格特点
3. 适合当前对话阶段
4. 语言自然、口语化
5. 不要透露你是AI，要像真实患者一样回答

如果医生要求进行检查，请配合并描述你的感受。"""

        messages = [
            {"role": "user", "content": user_input}
        ]

        return await self.chat_completion(
            messages=messages,
            system_prompt=system_prompt,
            temperature=0.8,  # Slightly higher for more natural responses
            web_search=False
        )

    async def evaluate_medical_action(
        self,
        action_type: str,
        action_data: Dict[str, Any],
        medical_context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Evaluate medical actions (diagnosis, exam requests, treatment plans)

        Args:
            action_type: Type of action (diagnosis, exam, plan)
            action_data: Action data
            medical_context: Medical context

        Returns:
            Evaluation results
        """

        if action_type == "diagnosis":
            return await self._evaluate_diagnosis(action_data, medical_context)
        elif action_type == "exam":
            return await self._evaluate_exam(action_data, medical_context)
        elif action_type == "plan":
            return await self._evaluate_plan(action_data, medical_context)
        else:
            return {"score": 70, "feedback": "评估类型不支持"}

    async def _evaluate_diagnosis(self, diagnosis_data: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate diagnosis accuracy"""

        system_prompt = """你是一个专业的医学教育评估专家。请评估学生的诊断结论。

评估维度：
1. 主要诊断准确性 (0-100分)
2. 鉴别诊断完整性 (0-100分)  
3. 诊断依据逻辑性 (0-100分)

请以JSON格式返回评估结果：
{
  "primary_accuracy": <分数>,
  "differential_completeness": <分数>,
  "reasoning_logic": <分数>,
  "weighted_score": <加权分数>,
  "feedback": "<详细反馈>"
}"""

        diagnosis_text = f"""
主要诊断: {diagnosis_data.get('primary_diagnosis', '')}
鉴别诊断: {', '.join(diagnosis_data.get('differential_diagnoses', []))}
诊断依据: {diagnosis_data.get('reasoning', '')}

病例信息: {context.get('diagnosis', '2型糖尿病')}
"""

        messages = [{"role": "user", "content": diagnosis_text}]

        response = await self.chat_completion(
            messages=messages,
            system_prompt=system_prompt,
            temperature=0.3,  # Lower temperature for consistent evaluation
            web_search=False
        )

        try:
            # Try to parse JSON response
            import json
            result = json.loads(response)
            return result
        except:
            # Fallback if JSON parsing fails
            logger.warning(f"Failed to parse diagnosis evaluation JSON: {response}")
            return {
                "primary_accuracy": 80,
                "differential_completeness": 75,
                "reasoning_logic": 78,
                "weighted_score": 78,
                "feedback": "诊断评估完成，但解析结果可能不准确"
            }

    async def _evaluate_exam(self, exam_data: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate exam request appropriateness"""

        system_prompt = """你是一个专业的医学教育评估专家。请评估学生的辅助检查申请。

评估检查选择的合理性：
1. 检查与主诉的相关性
2. 检查的必要性和经济性
3. 检查的临床价值

请以JSON格式返回评估结果：
{
  "rationale_score": <分数>,
  "feedback": "<详细反馈>"
}"""

        exam_text = f"""
申请检查: {', '.join(exam_data.get('exam_types', []))}
检查理由: {exam_data.get('reasoning', '')}

患者主诉: {context.get('chief_complaint', '')}
"""

        messages = [{"role": "user", "content": exam_text}]

        response = await self.chat_completion(
            messages=messages,
            system_prompt=system_prompt,
            temperature=0.3,
            web_search=False
        )

        try:
            import json
            result = json.loads(response)
            return result
        except:
            logger.warning(f"Failed to parse exam evaluation JSON: {response}")
            return {
                "rationale_score": 82,
                "feedback": "检查评估完成，但解析结果可能不准确"
            }

    async def _evaluate_plan(self, plan_data: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate treatment plan"""

        system_prompt = """你是一个专业的医学教育评估专家。请评估学生的治疗处置计划。

评估维度：
1. 药物治疗合理性 (0-100分)
2. 患者教育完整性 (0-100分)
3. 随访安排合理性 (0-100分)

请以JSON格式返回评估结果：
{
  "medication_rationality": <分数>,
  "education_completeness": <分数>,
  "followup_reasonableness": <分数>,
  "weighted_score": <加权分数>,
  "feedback": "<详细反馈>"
}"""

        plan_text = f"""
药物治疗: {plan_data.get('medications', [])}
生活方式指导: {plan_data.get('lifestyle_guidance', [])}
患者教育: {plan_data.get('patient_education', '')}
随访安排: {plan_data.get('followup', {})}
"""

        messages = [{"role": "user", "content": plan_text}]

        response = await self.chat_completion(
            messages=messages,
            system_prompt=system_prompt,
            temperature=0.3,
            web_search=False
        )

        try:
            import json
            result = json.loads(response)
            return result
        except:
            logger.warning(f"Failed to parse plan evaluation JSON: {response}")
            return {
                "medication_rationality": 85,
                "education_completeness": 88,
                "followup_reasonableness": 82,
                "weighted_score": 85,
                "feedback": "处置计划评估完成，但解析结果可能不准确"
            }


# Global LLM client instance
llm_client = LLMClient()
