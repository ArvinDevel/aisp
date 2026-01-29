import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

interface SOAPGuidance {
  stage: string;
  title: string;
  description: string;
  checklist: string[];
  tips: string[];
}

interface EnhancedTrainingProps {}

export const EnhancedTraining: React.FC<EnhancedTrainingProps> = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [session, setSession] = useState<any>(null);
  const [soapGuidance, setSoapGuidance] = useState<SOAPGuidance | null>(null);

  useEffect(() => {
    loadSession();
    loadMessages();
  }, [sessionId]);

  const loadSession = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/v1/training/sessions/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setSession(response.data.data.session);
        setSOAPGuidance(response.data.data.session.soap_stage);
      }
    } catch (error) {
      console.error('Failed to load session:', error);
    }
  };

  const loadMessages = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/v1/training/sessions/${sessionId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setMessages(response.data.data || []);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const setSOAPGuidance = (stage: string) => {
    const guidanceMap: Record<string, SOAPGuidance> = {
      'S': {
        stage: 'S',
        title: '主观资料采集 (Subjective)',
        description: '收集患者的主观感受和病史信息',
        checklist: [
          '主诉症状的特点（起病时间、性质、程度、诱因）',
          '现病史（发病经过、诊疗经过、用药史）',
          '既往史（既往健康状况、手术史、过敏史）',
          '个人史（生活习惯、职业、烟酒史）',
          '家族史（家族遗传病史）'
        ],
        tips: [
          '使用开放式问题引导患者详细描述',
          '注意症状的时间顺序和因果关系',
          '关注患者的主观感受和表达',
          '避免引导性提问',
          '适时总结和确认信息'
        ]
      },
      'O': {
        stage: 'O',
        title: '客观检查 (Objective)',
        description: '进行体格检查和辅助检查',
        checklist: [
          '生命体征（体温、脉搏、呼吸、血压）',
          '一般状况（发育、营养、意识状态）',
          '皮肤黏膜检查',
          '淋巴结检查',
          '头部及器官检查',
          '胸部检查',
          '腹部检查',
          '四肢脊柱检查',
          '神经系统检查'
        ],
        tips: [
          '按照系统顺序进行检查，避免遗漏',
          '先做一般检查，再做专科检查',
          '注意检查的规范性和准确性',
          '异常发现要详细描述',
          '正常发现也要记录'
        ]
      },
      'A': {
        stage: 'A',
        title: '评估诊断 (Assessment)',
        description: '综合分析病情，做出诊断和鉴别诊断',
        checklist: [
          '主要诊断的依据',
          '鉴别诊断的考虑',
          '病情严重程度评估',
          '病因分析',
          '病理生理机制',
          '并发症风险评估'
        ],
        tips: [
          '基于病史和检查结果综合分析',
          '考虑最常见的诊断，然后是少见病',
          '要有鉴别诊断的意识',
          '评估病情的严重程度',
          '考虑并发症和风险因素'
        ]
      },
      'P': {
        stage: 'P',
        title: '治疗计划 (Plan)',
        description: '制定全面的治疗和管理方案',
        checklist: [
          '治疗目标设定',
          '药物治疗方案',
          '非药物治疗措施',
          '患者教育内容',
          '随访计划安排',
          '预后评估'
        ],
        tips: [
          '治疗目标要具体、可衡量',
          '药物选择要合理，考虑副作用',
          '非药物治疗与药物治疗相结合',
          '患者教育要个体化、可理解',
          '随访计划要明确时间节点',
          '考虑患者的依从性和经济状况'
        ]
      }
    };
    
    setSoapGuidance(guidanceMap[stage] || null);
  };

  const getStageColor = (stage: string) => {
    switch(stage) {
      case 'S': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'O': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'A': return 'bg-green-100 text-green-800 border-green-200';
      case 'P': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `http://localhost:3001/api/v1/training/sessions/${sessionId}/messages`,
        { message: inputMessage },
        { headers: { Authorization: `Bearer ${token}` }
      );

      if (response.data.success) {
        setInputMessage('');
        loadMessages();
        if (response.data.soap_stage) {
          setSOAPGuidance(response.data.soap_stage);
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  if (!session || !soapGuidance) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 py-8">
          
          {/* Main Training Area */}
          <div className="lg:col-span-3">
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-6 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="border-b border-gray-200 pb-4 mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      {session.variant.title}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStageColor(session.soap_stage)}`}>
                        {session.soap_stage} - {soapGuidance.title}
                      </span>
                      <span className="text-sm text-gray-500">
                        第 {session.turn_count} 轮对话
                      </span>
                    </div>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="h-96 flex flex-col bg-gray-50 rounded-lg p-4 mb-4 overflow-y-auto">
                  <div className="flex-1 space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${
                          message.sender === 'student' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                            message.sender === 'student' 
                              ? 'bg-blue-500 text-white' 
                              : 'bg-gray-200 text-gray-900'
                          }`}
                        >
                          <p className="text-sm">{message.content}</p>
                          <p className="text-xs mt-1 text-gray-500">
                            {new Date(message.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Input Area */}
                <div className="border-t border-gray-200 pt-4">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          sendMessage();
                        }
                      }}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="输入您的问题或检查请求..."
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!inputMessage.trim()}
                      className="px-4 py-2 bg-indigo-600 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:bg-indigo-400"
                    >
                      发送
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SOAP Guidance Panel */}
          <div className="lg:col-span-1">
            <div className={`${getStageColor(session.soap_stage)} rounded-lg p-6 sticky top-8`}>
              <div className="space-y-6">
                {/* Stage Header */}
                <div>
                  <h3 className="text-lg font-bold mb-2">{soapGuidance.title}</h3>
                  <p className="text-sm opacity-90">{soapGuidance.description}</p>
                </div>

                {/* Checklist */}
                <div>
                  <h4 className="font-medium mb-3">📋 检查要点</h4>
                  <ul className="space-y-2">
                    {soapGuidance.checklist.map((item, index) => (
                      <li key={index} className="flex items-start text-sm">
                        <span className="mr-2">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tips */}
                <div>
                  <h4 className="font-medium mb-3">💡 专业技巧</h4>
                  <div className="space-y-2">
                    {soapGuidance.tips.map((tip, index) => (
                      <div key={index} className="text-sm flex items-start">
                        <span className="mr-2">✓</span>
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};