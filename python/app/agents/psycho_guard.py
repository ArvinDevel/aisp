"""
Psycho Guard Agent - 心理状态Agent

负责分析用户的情感状态，提供共情和沟通建议。
"""

from typing import Dict, Any, List
from app.models.schemas import AgentOutput, SessionState, VariantData
from app.core.logging import logger


class PsychoGuardAgent:
    """心理状态Agent"""

    def __init__(self):
        self.name = "psycho_guard"
        self.emotion_keywords = {
            "anxious": ["担心", "害怕", "焦虑", "紧张"],
            "angry": ["生气", "愤怒", "不满"],
            "sad": ["难过", "伤心", "沮丧"],
            "confused": ["困惑", "不清楚", "不懂"],
            "cooperative": ["明白", "同意", "配合"],
            "neutral": []
        }

    async def analyze_emotion(self,
                             user_input: str,
                             session_state: SessionState,
                             variant_data: VariantData) -> AgentOutput:
        """
        分析用户的情感状态和沟通风格

        Args:
            user_input: 用户输入
            session_state: 当前会话状态
            variant_data: 病例变体数据

        Returns:
            AgentOutput: 情感分析结果
        """

        try:
            # 分析用户情绪
            user_emotion = self._analyze_user_emotion(user_input)

            # 分析沟通风格
            communication_style = self._analyze_communication_style(user_input)

            # 生成语气建议
            tone_suggestion = self._generate_tone_suggestion(
                user_emotion, communication_style, variant_data
            )

            # 检查RESPECT框架使用
            respect_score = self._check_respect_framework(user_input)

            output = {
                "user_emotion": user_emotion,
                "communication_style": communication_style,
                "tone_suggestion": tone_suggestion,
                "respect_score": respect_score,
                "communication_feedback": self._generate_feedback(
                    respect_score, communication_style
                )
            }

            logger.info(f"PsychoGuard analysis completed: {output}")

            return AgentOutput(
                agent_name=self.name,
                output=output
            )

        except Exception as e:
            logger.error(f"PsychoGuard analysis error: {e}")
            return AgentOutput(
                agent_name=self.name,
                output={
                    "user_emotion": "neutral",
                    "communication_style": "professional",
                    "tone_suggestion": "温和专业",
                    "respect_score": 0.7,
                    "communication_feedback": "保持专业沟通",
                    "error": str(e)
                }
            )

    def _analyze_user_emotion(self, user_input: str) -> str:
        """分析用户情绪"""
        for emotion, keywords in self.emotion_keywords.items():
            for keyword in keywords:
                if keyword in user_input:
                    return emotion

        return "neutral"

    def _analyze_communication_style(self, user_input: str) -> str:
        """分析沟通风格"""

        # 检查开放式问题
        open_questions = ["什么", "如何", "为什么", "怎么样", "感觉", "告诉"]
        open_count = sum(1 for q in open_questions if q in user_input)

        # 检查封闭式问题
        closed_questions = ["是吗", "对吗", "吗？"]
        closed_count = sum(1 for q in closed_questions if q in user_input)

        # 检查共情表达
        empathy_words = ["理解", "知道", "明白", "抱歉", "难受", "辛苦"]
        empathy_count = sum(1 for w in empathy_words if w in user_input)

        if empathy_count >= 2:
            return "empathetic"
        elif open_count >= closed_count:
            return "open_questioning"
        elif closed_count > open_count:
            return "closed_questioning"
        else:
            return "neutral"

    def _generate_tone_suggestion(self,
                                 user_emotion: str,
                                 communication_style: str,
                                 variant_data: VariantData) -> str:
        """生成语气建议"""

        # 检查患者性格
        personality = variant_data.personality
        patient_emotion = personality.get("baseline_emotion", "neutral")
        anxiety_level = personality.get("anxiety_level", 0.5)

        suggestions = []

        if patient_emotion == "anxious":
            suggestions.append("使用安慰性语言")
        if anxiety_level > 0.7:
            suggestions.append("给予更多解释")
        if user_emotion == "angry":
            suggestions.append("保持冷静专业")
        if communication_style == "closed_questioning":
            suggestions.append("尝试开放式问题")

        if not suggestions:
            suggestions.append("保持温和专业")

        return "，".join(suggestions)

    def _check_respect_framework(self, user_input: str) -> float:
        """
        检查RESPECT框架使用情况

        RESPECT框架：
        R - Rapport (建立关系)
        E - Empathy (共情)
        S - Support (支持)
        P - Partnership (伙伴关系)
        E - Education (教育)
        C - Cultural Competence (文化能力)
        T - Trust (信任)
        """

        respect_elements = {
            "Rapport": ["您好", "早上好", "请问", "打扰了"],
            "Empathy": ["理解", "知道", "抱歉", "辛苦", "难受"],
            "Support": ["帮助", "支持", "一起", "配合"],
            "Partnership": ["我们", "商量", "一起决定"],
            "Education": ["解释", "告诉", "建议", "注意"],
            "Cultural": ["习惯", "文化", "信仰", "传统"],
            "Trust": ["保密", "放心", "安全", "可靠"]
        }

        total_elements = len(respect_elements)
        found_elements = 0

        for element, keywords in respect_elements.items():
            if any(keyword in user_input for keyword in keywords):
                found_elements += 1

        return min(1.0, found_elements / total_elements * 1.5)

    def _generate_feedback(self, respect_score: float, communication_style: str) -> str:
        """生成沟通反馈"""

        if respect_score >= 0.8:
            feedback = "沟通技巧优秀"
        elif respect_score >= 0.6:
            feedback = "沟通技巧良好"
        elif respect_score >= 0.4:
            feedback = "沟通技巧一般，建议加强共情表达"
        else:
            feedback = "沟通技巧有待提升，多使用开放式问题"

        if communication_style == "empathetic":
            feedback += "，共情能力强"
        elif communication_style == "open_questioning":
            feedback += "，善于引导患者表达"

        return feedback
